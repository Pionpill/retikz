import type { CanonicalScopeInheritance, CompositeCompileContext, IRScopeProps } from '@retikz/core';
import {
  CompileExpansionKind,
  LayoutChildProbeKind,
  createContractViolationError,
  guardProviderOutput,
  isFatalProbeError,
} from '@retikz/core';

import type { CompositeReplayMaterializeContext } from '../../runtime';
import { contextReadsMatch, enterContext, findBinding, readBinding } from '../../runtime';
import { freezeOccurrence, wrapLayoutProbeError } from '../../shared';
import type { SubtreeCompileRuntime } from '../subtree';
import { createLayoutChildFailure } from './failure';
import { readCompositeChild } from './handle';
import { boundsRectOf, contributionOfBounds, projectContribution } from './layout';
import type { CompositeProbeContext } from './probe';
import { evaluateCompositeLayout, probeCompositeLayout } from './probe';
import { cloneLayoutProposal } from './proposal';

/** 同一组件回调内共享的探测序号，不跨回调复用 */
export type CompositeProbeSequence = { /** 下一个探测位置序号 */ index: number };

/** 创建尺寸测量回调，复用测量缓存并将可恢复错误转换为失败结果 */
const createMeasureChild = (
  probeContext: CompositeProbeContext,
  frame: SubtreeCompileRuntime,
  probeSequence: CompositeProbeSequence,
  inheritance: CanonicalScopeInheritance,
): CompositeCompileContext['measureChild'] => {
  const { runtime, owner, key: ownerKey, occurrence, compositeDepth } = probeContext;
  let measurementEnvironmentIdentity: number | undefined;
  return (nextChild, proposal, axis) => {
    /** 准备布局约束与子项，绑定子项必须属于当前回调 */
    const clonedProposal = cloneLayoutProposal(proposal, ownerKey, occurrence);
    const inputEntry = runtime.state.composite.outputChildren.get(nextChild);
    if (inputEntry !== undefined && (inputEntry.owner !== owner || inputEntry.child.kind !== 'bound'))
      throw createContractViolationError(`${owner.label} measureChild requires a child from this callback`);
    const inputs = inputEntry?.child.kind === 'bound' ? inputEntry.child.runtimeInputs : undefined;
    const child =
      inputEntry?.child.kind === 'bound'
        ? inputEntry.child.child
        : guardProviderOutput(owner.label, () =>
            readCompositeChild(owner.label, nextChild, `layoutChild input at probe ${probeSequence.index}`),
          );
    const probeIndex = probeSequence.index++;

    if ('paintOnly' in child && child.paintOnly)
      return { kind: 'resolved', result: contributionOfBounds(axis, { x: 0, y: 0, width: 0, height: 0 }) };

    /** 按子项、测量轴、约束和有效编译环境查询尺寸缓存 */
    // ⚡同一回调的稳定环境只序列化一次，跨回调按内容共享短编号
    measurementEnvironmentIdentity ??= runtime.state.composite.internMeasurementContent(
      JSON.stringify([inheritance.defaults, inheritance.theme, frame.context.transformChains, compositeDepth]),
    );
    const cacheKey = JSON.stringify([
      runtime.state.composite.identityOf(inputs?.source ?? nextChild),
      inputs === undefined ? runtime.state.composite.identityOf(owner) : null,
      inputs?.sourcePath,
      runtime.state.composite.internMeasurementChild(child),
      axis,
      clonedProposal,
      measurementEnvironmentIdentity,
      inputs?.bindings.map(input => [input.path, runtime.state.composite.identityOf(input.input)]),
      runtime.state.composite.identityOf(runtime.state.execution.namespaceStack.measurementIdentity),
    ]);
    const environment = enterContext(frame.context.subtreeContext, inputs?.provided);
    const cached = runtime.state.composite.getMeasurement(cacheKey);
    if (cached && contextReadsMatch(environment, cached.reads)) {
      if (environment?.observe && cached.reads) {
        for (const key of cached.reads.keys()) readBinding(environment, key);
      }
      return { kind: 'resolved', result: cached.result };
    }

    // ⚡只有实际试算才创建位置快照，命中缓存仍保留探测序号推进
    const probeOccurrence = freezeOccurrence({
      sourcePath: occurrence.sourcePath,
      expansionPath: [...occurrence.expansionPath, { kind: CompileExpansionKind.Probe, index: probeIndex }],
    });

    /** 未命中缓存时隔离求值，优先使用尺寸贡献，否则从完整布局中提取尺寸 */
    try {
      let reads: Map<object, unknown> | undefined;
      // 普通叶子不会调用 Composite；测量它时不创建读取观察器
      const observesContext = 'namespace' in child || child.type === 'scope';
      const { laid } = evaluateCompositeLayout(
        observesContext
          ? {
              ...probeContext,
              subtreeContext: {
                bindings: environment?.bindings,
                observe(key, binding) {
                  environment?.observe?.(key, binding);
                  if (binding === findBinding(environment, key))
                    (reads ??= new Map()).set(key, binding?.values.get(key));
                },
              },
            }
          : probeContext,
        { child, proposal: clonedProposal, occurrence: probeOccurrence },
        {
          scopeChain: frame.context.transformChains,
          scopeDefaults: inheritance.defaults,
          theme: inheritance.theme,
          inputs,
        },
        { measurementAxis: axis },
      );
      const allocation = laid.layout.contribution ?? contributionOfBounds(axis, boundsRectOf(laid));
      const result = projectContribution(allocation, clonedProposal);
      runtime.state.composite.setMeasurement(cacheKey, { result, reads });
      return { kind: 'resolved', result };
    } catch (thrown) {
      if (isFatalProbeError(thrown)) throw thrown;
      const failure = createLayoutChildFailure(
        runtime.state.composite.failures,
        owner,
        wrapLayoutProbeError(thrown),
        'namespace' in child ? `${child.namespace}.${child.type}` : child.type,
        probeOccurrence,
      );
      return { kind: 'failed', failure };
    }
  };
};

/** 创建布局试算回调，保存可供后续重放的事务及重新物化能力 */
const createLayoutChild = (
  probeContext: CompositeProbeContext,
  frame: SubtreeCompileRuntime,
  probeSequence: CompositeProbeSequence,
  inheritance: CanonicalScopeInheritance,
  scopes: ReadonlyArray<Pick<IRScopeProps, 'theme' | 'defaults'>>,
): CompositeCompileContext['layoutChild'] => {
  const { runtime, owner, key, occurrence } = probeContext;
  return (nextChild, proposal) => {
    /** 准备布局约束与子项，保留绑定子项的运行时输入 */
    const clonedProposal = cloneLayoutProposal(proposal, key, occurrence);
    const inputEntry = runtime.state.composite.outputChildren.get(nextChild);
    if (inputEntry !== undefined && (inputEntry.owner !== owner || inputEntry.child.kind !== 'bound'))
      throw createContractViolationError(
        `${owner.label} layoutChild requires an authored or bound child from this callback`,
      );

    const probeInputs = inputEntry?.child.kind === 'bound' ? inputEntry.child.runtimeInputs : undefined;
    const child =
      inputEntry?.child.kind === 'bound'
        ? inputEntry.child.child
        : guardProviderOutput(owner.label, () =>
            readCompositeChild(owner.label, nextChild, `layoutChild input at probe ${probeSequence.index}`),
          );
    const probeOccurrence = freezeOccurrence({
      sourcePath: occurrence.sourcePath,
      expansionPath: [...occurrence.expansionPath, { kind: CompileExpansionKind.Probe, index: probeSequence.index }],
    });
    probeSequence.index += 1;

    /** 完整试算子树，取得布局结果及尚未提交的重放事务 */
    try {
      const childProbe = {
        ...probeContext,
        subtreeContext: enterContext(frame.context.subtreeContext, probeInputs?.provided),
      };
      const probeTarget = { child, proposal: clonedProposal, occurrence: probeOccurrence };
      const probed = probeCompositeLayout(childProbe, probeTarget, {
        scopeChain: frame.context.transformChains,
        scopeDefaults: inheritance.defaults,
        theme: inheritance.theme,
        scopeChainApplied: false,
        inputs: probeInputs,
      });
      const { layoutResult, transaction } = probed;
      transaction.placement = inputEntry?.placement ?? inputEntry;
      transaction.declaration = {
        child,
        proposal: clonedProposal,
        scopes,
        inputs: probeInputs,
        index: probeOccurrence.expansionPath.at(-1)!.index,
      };

      /** 重放环境变化时，根据新的继承配置、主题和变换重新生成事务 */
      transaction.materialize = (materializeContext: CompositeReplayMaterializeContext) =>
        probeCompositeLayout(childProbe, probeTarget, {
          ...materializeContext,
          scopeChainApplied: true,
          inputs: probeInputs,
        }).transaction;

      /** 登记结果与凭据的归属，后续由输出预检和 replay 提交阶段消费 */
      runtime.state.composite.replayTransactions.set(layoutResult.replay, transaction);
      runtime.state.composite.layoutResults.set(layoutResult, {
        owner,
        replay: layoutResult.replay,
        resolvePathTargets: probed.resolvePathTargets,
      });

      return Object.freeze({ kind: LayoutChildProbeKind.Resolved, result: layoutResult });
    } catch (thrown) {
      if (isFatalProbeError(thrown)) throw thrown;

      const error = wrapLayoutProbeError(thrown);
      const fallbackProviderKey = 'namespace' in child ? `${child.namespace}.${child.type}` : child.type;
      const failure = createLayoutChildFailure(
        runtime.state.composite.failures,
        owner,
        error,
        fallbackProviderKey,
        probeOccurrence,
      );

      return Object.freeze({ kind: LayoutChildProbeKind.Failed, failure });
    }
  };
};

/** 组合当前主题下的尺寸测量与布局试算操作，两者共享同一回调的归属和探测序号 */
export const createCompositeMeasurementMethods = (
  probeContext: CompositeProbeContext,
  frame: SubtreeCompileRuntime,
  probeSequence: CompositeProbeSequence,
  inheritance: CanonicalScopeInheritance,
  scopes: ReadonlyArray<Pick<IRScopeProps, 'theme' | 'defaults'>> = [],
): Pick<CompositeCompileContext, 'measureChild' | 'layoutChild'> => ({
  measureChild: createMeasureChild(probeContext, frame, probeSequence, inheritance),
  layoutChild: createLayoutChild(probeContext, frame, probeSequence, inheritance, scopes),
});
