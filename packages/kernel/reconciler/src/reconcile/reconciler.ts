import type { AnyCompositeDefinition, IRScene } from '@retikz/core';
import { RetikzError } from '@retikz/foundation';

import type { CompileOptions, SceneCompilationSnapshot } from '../compile';
import { compileScene, createCompileRuntime, createSceneBindingResolver, formatCompileWarning } from '../compile';
import { RetikzReconcilerError, RetikzReconcilerErrorCode } from '../error';
import type { SceneCommit } from '../scene';
import type { WeaveBatch, WeavePreparedUpdate } from '../weave';
import { WeaveManager } from '../weave';
import {
  ReconcilerLifecyclePhase,
  ReconcilerMode,
  ReconcilerStatus,
  ReconcilerTraceUnit,
  ReconcilerUpdateStrategy,
} from './constants';
import { DeferredPreparation } from './deferred';
import type { ReconcilerDiagnostic, ReconcilerPreparedCommit, ReconcilerResult, SceneReconcilerOptions } from './types';

let nextOutputBaseline = 0;

/**
 * 同步协调场景编译与单个输出目标的事务性会话管理器，不依赖 DOM
 * @template TComposite 会话注册的复合组件定义联合类型，默认为 `AnyCompositeDefinition`
 */
export class SceneReconciler<const TComposite extends AnyCompositeDefinition = AnyCompositeDefinition> {
  private current: ReconcilerResult<TComposite> | undefined;
  private weave: WeaveManager<TComposite> | undefined;
  private deferred?: DeferredPreparation;
  private status: ReconcilerStatus = ReconcilerStatus.Idle;
  /** 输出目标清理是否已成功完成；无清理回调也视为完成，失败时保持 false 以允许重试 */
  private targetDisposed = false;
  /** 已挂载会话等待成功清理的观测记录，清理失败时保留以供重试 */
  private pendingUnmount = false;
  /** 已隔离的观察或资源释放异常，读取后清空 */
  private readonly diagnosticQueue: Array<ReconcilerDiagnostic> = [];

  /** 从当前执行选项读取模式，不重复保存派生状态 */
  private get mode(): ReconcilerMode {
    return this.execution.mode ?? ReconcilerMode.Full;
  }

  /**
   * 创建新的场景协调会话
   * @param options 初始编译配置，默认 `{}`
   * @param execution 编译模式、输出目标与观测配置，默认 `{}`
   */
  constructor(
    private options: CompileOptions<TComposite> = {},
    private readonly execution: SceneReconcilerOptions = {},
  ) {}

  /**
   * 首次建立计算状态并发布完整编译结果
   * @param source 初始场景 IR
   * @returns 首次发布的会话结果（`revision` 为 `0`）
   * @throws 会话非空闲、已挂载或编译/提交失败时抛出 `RetikzReconcilerError` 或领域错误
   */
  mount(source: IRScene): ReconcilerResult<TComposite> {
    this.assertIdle();
    if (this.current !== undefined) throw this.contractError('Session is already mounted');
    return this.replace(source);
  }

  /**
   * 使用新场景 IR 执行完整重建；准备阶段失败时保留原有已发布状态
   * @param source 新的完整场景 IR
   * @param options 本次及后续复用的编译配置，默认沿用当前配置
   * @returns 发布后的最新会话结果
   * @throws 会话非空闲或编译/提交失败时抛出 `RetikzReconcilerError` 或领域错误
   */
  replace(source: IRScene, options = this.options): ReconcilerResult<TComposite> {
    this.assertIdle();
    const phase = this.current === undefined ? ReconcilerLifecyclePhase.Mount : ReconcilerLifecyclePhase.Update;
    this.status = ReconcilerStatus.Preparing;
    try {
      let deferred: DeferredPreparation | undefined;
      let weave: WeaveManager<TComposite> | undefined;
      let compilation: SceneCompilationSnapshot<TComposite>;
      let traceUnit: ReconcilerTraceUnit;
      let visited: number;
      let message: SceneCommit | undefined;
      const execution = this.execution.target ? { ...this.execution, captureProvenance: true } : this.execution;
      if (this.mode === ReconcilerMode.Full) {
        compilation = compileScene<TComposite>(source, createCompileRuntime(source, options, execution));
        if (this.execution.target) {
          const { provenance, ...result } = compilation;
          if (!provenance) throw this.contractError('Missing scene bindings for the output target');
          message = {
            kind: 'snapshot',
            revision: this.nextRevision(),
            scene: result.result.scene,
            identities: provenance.occurrences.map(createSceneBindingResolver('snapshot-' + ++nextOutputBaseline)),
          };
          if (!this.execution.captureProvenance) compilation = result;
        }
        traceUnit = ReconcilerTraceUnit.SceneCompile;
        visited = 1;
      } else {
        weave = new WeaveManager(source, options, this.execution);
        deferred = new DeferredPreparation();
        const prepared = weave.mount(
          this.execution.target ? this.nextRevision() : undefined,
          deferred.enqueue.bind(deferred),
        );
        compilation = prepared.compilation;
        message = prepared.message;
        traceUnit = ReconcilerTraceUnit.ElementCompile;
        visited = prepared.visited;
      }
      const candidate: ReconcilerResult<TComposite> = {
        revision: this.nextRevision(),
        compilation,
      };
      const published = this.publish(candidate, weave, undefined, options, message, deferred);
      this.options = options;
      this.reportTrace(phase, 'full', traceUnit, visited);
      return published;
    } catch (cause) {
      if (cause instanceof RetikzError) throw cause;
      throw new RetikzReconcilerError({
        code: RetikzReconcilerErrorCode.Compile,
        message: 'Failed to prepare the compilation',
        cause,
      });
    } finally {
      this.endUpdate();
    }
  }

  /**
   * 应用增量元素批次更新；`expected` 按对象身份校验会话与版本一致性
   * @param batch 待应用的元素变更批次
   * @param expected 批次基于的当前会话结果，默认调用 `this.read()`
   * @returns 更新后的会话结果；无变更且非强制全量策略时返回 `expected`
   * @throws 会话非空闲、`expected` 过期、非增量会话或编译/提交失败时抛出 `RetikzReconcilerError` 或领域错误
   */
  update(batch: WeaveBatch, expected: ReconcilerResult<TComposite> = this.read()): ReconcilerResult<TComposite> {
    this.assertIdle();
    if (expected !== this.current) throw this.contractError('The update belongs to a stale session result');
    if (this.weave === undefined) throw this.contractError('Non-incremental sessions do not support Weave batches');
    if (batch.patched.length === 0 && this.execution.updateStrategy !== ReconcilerUpdateStrategy.Full) return expected;
    this.status = ReconcilerStatus.Preparing;
    try {
      const prepared = this.weave.prepareUpdate(
        batch,
        this.execution.updateStrategy === ReconcilerUpdateStrategy.Full,
        this.execution.target ? this.nextRevision() : undefined,
      );
      const published = this.publish(
        { revision: this.nextRevision(), compilation: prepared.compilation },
        this.weave,
        prepared,
      );
      this.reportTrace(
        ReconcilerLifecyclePhase.Update,
        this.execution.updateStrategy === ReconcilerUpdateStrategy.Full ? 'full' : 'incremental',
        ReconcilerTraceUnit.ElementCompile,
        prepared.visited,
      );
      return published;
    } finally {
      this.endUpdate();
    }
  }

  /**
   * 复用当前编译结果，仅重新准备并提交输出目标
   * @returns 递增版本号后的会话结果
   * @throws 会话非空闲、未挂载或输出提交失败时抛出 `RetikzReconcilerError`
   */
  updateTarget(): ReconcilerResult<TComposite> {
    this.assertIdle();
    const current = this.read();
    this.status = ReconcilerStatus.Preparing;
    try {
      return this.publish({ ...current, revision: this.nextRevision() }, this.weave);
    } finally {
      this.endUpdate();
    }
  }

  /**
   * 读取当前已发布的会话结果；准备期间仍返回旧结果，提交期间拒绝重入
   * @returns 最近一次成功发布的会话结果
   * @throws 会话未挂载、正在提交、已损坏或已释放时抛出 `RetikzReconcilerError`
   */
  read(): ReconcilerResult<TComposite> {
    if (
      this.status === ReconcilerStatus.Committing ||
      this.status === ReconcilerStatus.Broken ||
      this.status === ReconcilerStatus.Disposed
    )
      throw this.contractError(`Cannot read a ${this.status} session`);
    if (this.current === undefined) throw this.contractError('Session is not mounted');
    return this.current;
  }

  /**
   * 查询当前已发布树中的作用域稳定标识，仅允许空闲的增量会话调用
   * @param path 从根开始逐层定位 `children` 的下标路径，默认 `[]`（表示根）
   * @param expected 路径所属的当前会话结果，默认调用 `this.read()`；旧结果或其它会话的结果会被拒绝
   * @returns 容器存续期间稳定的作用域标识，可用于批次的 `scopeId` 或 `parentId`；完整替换后需重新查询
   * @throws 会话非空闲、`expected` 过期、非增量会话或路径无效时抛出 `RetikzReconcilerError`
   */
  getScopeId(path: ReadonlyArray<number> = [], expected: ReconcilerResult<TComposite> = this.read()): string {
    this.assertIdle();
    if (expected !== this.current) throw this.contractError('The scope query belongs to a stale session result');
    if (this.weave === undefined) throw this.contractError('Non-incremental sessions do not expose scope addresses');
    return this.weave.getScopeId(path);
  }

  /**
   * 读取并清空已累积的非致命诊断列表
   * @returns 自上次读取以来的非致命诊断快照
   */
  diagnostics(): ReadonlyArray<ReconcilerDiagnostic> {
    return this.diagnosticQueue.splice(0);
  }

  /**
   * 释放会话持有的编译状态与输出目标资源；允许在恢复失败后调用清理
   * @throws 在准备或提交进行期间调用时抛出 `RetikzReconcilerError`
   */
  dispose(): void {
    if (this.targetDisposed) return;
    if (this.status === ReconcilerStatus.Preparing || this.status === ReconcilerStatus.Committing)
      throw this.contractError('Cannot dispose an active update');
    this.status = ReconcilerStatus.Disposed;
    this.pendingUnmount ||= this.current !== undefined;
    this.current = undefined;
    this.weave = undefined;
    this.deferred?.cancel();
    this.deferred = undefined;
    try {
      this.execution.target?.dispose?.();
      this.targetDisposed = true;
      if (this.pendingUnmount) {
        this.pendingUnmount = false;
        this.reportTrace(ReconcilerLifecyclePhase.Unmount, 'dispose', ReconcilerTraceUnit.Session, 1);
      }
    } catch (cause) {
      this.diagnosticQueue.push({
        code: 'RECONCILER_CLEANUP_FAILED',
        phase: 'dispose',
        severity: 'error',
        message: 'Failed to dispose the output target',
        cause,
      });
    }
  }

  /** 保留两侧恢复依据，直到双方均提交成功 */
  private publish(
    candidate: ReconcilerResult<TComposite>,
    weave: WeaveManager<TComposite> | undefined,
    prepared?: WeavePreparedUpdate<TComposite>,
    options = this.options,
    output = prepared?.message,
    deferred?: DeferredPreparation,
  ): ReconcilerResult<TComposite> {
    let target: ReconcilerPreparedCommit | undefined;
    try {
      if (this.execution.target !== undefined) {
        const previous = this.current;
        if (!output && (!previous || previous.compilation !== candidate.compilation))
          throw this.contractError('Missing scene output commit');
        const message = output ?? {
          kind: 'patch',
          baseRevision: previous!.revision,
          revision: candidate.revision,
          patches: [],
        };
        target = this.execution.target.prepare(message);
      }
      this.status = ReconcilerStatus.Committing;
      prepared?.commit();
      target?.commit();
    } catch (cause) {
      const recoveryErrors: Array<unknown> = [];
      try {
        target?.rollback();
      } catch (error) {
        recoveryErrors.push(error);
      }
      try {
        prepared?.rollback();
      } catch (error) {
        recoveryErrors.push(error);
      }
      this.releaseCommit(target);
      if (recoveryErrors.length > 0) {
        this.status = ReconcilerStatus.Broken;
        throw new RetikzReconcilerError({
          code: RetikzReconcilerErrorCode.Contract,
          message: 'Failed to restore the previous committed result',
          cause,
          details: { recoveryErrors },
        });
      }
      if (cause instanceof RetikzError) throw cause;
      throw new RetikzReconcilerError({
        code: RetikzReconcilerErrorCode.Compile,
        message: 'Failed to publish the compilation',
        cause,
      });
    }
    prepared?.finish();
    const previous = this.current;
    this.current = candidate;
    this.weave = weave;
    this.deferred?.cancel();
    this.deferred = deferred;
    deferred?.start();
    this.releaseCommit(target);
    if (previous?.compilation !== candidate.compilation) {
      for (const warning of candidate.compilation.diagnostics) {
        try {
          if (options.onWarn !== undefined) options.onWarn(warning);
          else if (__DEV__) console.warn(formatCompileWarning(warning));
        } catch (cause) {
          this.diagnosticQueue.push({
            code: 'RECONCILER_WARNING_FAILED',
            phase: 'warn',
            severity: 'warning',
            message: 'Warning callback failed',
            cause,
          });
        }
      }
    }
    return candidate;
  }

  /** 观测失败不能改变已经发布的编译结果 */
  private reportTrace(
    phase: ReconcilerLifecyclePhase,
    outcome: 'full' | 'incremental' | 'dispose',
    unit: ReconcilerTraceUnit,
    visited: number,
  ): void {
    try {
      this.execution.trace?.({
        owner: 'kernel/reconciler',
        phase,
        unit,
        outcome,
        visited,
        reused: 0,
        changed: visited,
      });
    } catch (cause) {
      this.diagnosticQueue.push({
        code: 'RECONCILER_TRACE_FAILED',
        phase: 'trace',
        severity: 'warning',
        message: 'Trace callback failed',
        cause,
      });
    }
  }

  /** 清理失败不撤销已提交结果 */
  private releaseCommit(target: ReconcilerPreparedCommit | undefined): void {
    try {
      target?.dispose();
    } catch (cause) {
      this.diagnosticQueue.push({
        code: 'RECONCILER_CLEANUP_FAILED',
        phase: 'release',
        severity: 'warning',
        message: 'Failed to release the prepared commit',
        cause,
      });
    }
  }

  /** 结束本次调用，恢复失败的会话继续保持阻断 */
  private endUpdate(): void {
    if (this.status !== ReconcilerStatus.Broken && this.status !== ReconcilerStatus.Disposed)
      this.status = ReconcilerStatus.Idle;
  }

  private assertIdle(): void {
    if (this.status !== ReconcilerStatus.Idle) throw this.contractError(`Cannot update a ${this.status} session`);
  }

  private nextRevision(): number {
    return (this.current?.revision ?? -1) + 1;
  }

  private contractError(message: string): RetikzReconcilerError {
    return new RetikzReconcilerError(RetikzReconcilerErrorCode.Contract, message);
  }
}
