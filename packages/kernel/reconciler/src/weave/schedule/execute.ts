import type { AnyCompositeDefinition, IRChild } from '@retikz/core';
import { createContractViolationError, projectPublishedReference } from '@retikz/core';
import { createIdAllocator, jsonStructuralEquals } from '@retikz/foundation';

import {
  assembleCompileSubtree,
  assembleCoordinate,
  assembleNode,
  assemblePaths,
  CompileElementExecutor,
  createExecutionInvariantError,
  finalizeSceneCompilation,
  queuePathChild,
} from '../../execute';
import type { CompositeMemoSlot, CompileNamespaceKey } from '../../execute';
import { captureWeaveContribution, materializeWeaveContribution, materializeWeaveOutput } from '../contribution';
import { executeWeaveCoordinate, executeWeaveNode, executeWeavePath } from '../element';
import type { WeaveCompositeEntry, WeaveEntry, WeaveReferenceRead, WeaveRoot, WeaveScopeEntry } from '../shared';
import { matchWeaveReferences } from '../shared';
import { contextMatches, initializeWeaveExecution, lookupWeaveReference, namespaceOf, scopeFacts } from './binding';
import {
  ensureWeaveDependencies,
  ensureWeaveEntry,
  notifyWeaveConsumers,
  notifyWeaveEntry,
  requireWeaveProjection,
} from './dependency';
import { createCompositeElementDispatcher, createWeaveCompositeStage } from './dispatcher';
import { appendExecutionOutput, appendWeaveOutput, collectDeclarationsIfChanged, layoutOf, outputOf } from './output';
import { WeaveTaskQueue } from './queue';
import { collectWeaveRootBlocks } from './root-output';
import { prepareScheduledScope, projectScheduledScope, publishScheduledScope } from './scope';
import { outputTaskAddress, prepareTaskAddress } from './task';
import type { WeaveTaskAddress } from './task';
import type {
  WeaveElementExecution,
  WeaveExecutionContext,
  WeaveExecutionRuntime,
  WeaveExecutionSelection,
} from './types';

const consumeEntry = (run: WeaveExecutionRuntime, entry: WeaveEntry): void => {
  run.selection.pending.get(entry)?.consume();
  run.selection.pending.delete(entry);
};

/** 计算作者 Composite，并将本次读取事实留在候选工作区 */
const executeComposite = (
  run: WeaveExecutionRuntime,
  entry: WeaveCompositeEntry,
  execution: WeaveElementExecution,
): void => {
  const {
    context: { runtime, transaction, paths, captureProvenance },
    selection: { canReuse },
    rootExecutor,
    addressed,
  } = run;
  const state = transaction.readState(entry);
  const path = paths.get(entry)!;
  const previous = entry.current;
  const compatible =
    canReuse(entry) &&
    previous?.origin.own.namespace === state.origin.own.namespace &&
    previous.origin.own.type === state.origin.own.type;
  const candidate = transaction.editState(entry);
  candidate.memo = compatible ? previous.memo : undefined;
  candidate.declarations = compatible ? previous.declarations : undefined;
  // 仅从兼容实例的已提交阶段读取旧记录；本轮记录写入候选状态，回滚不影响旧记录
  const current = compatible ? previous.stage : undefined;
  const next = createWeaveCompositeStage();
  candidate.stage = next;
  execution.executor.output.compositeDispatcher = createCompositeElementDispatcher(
    current,
    next,
    state.parent.type === 'root' ? 'root' : 'nested',
  );
  const reads: Array<WeaveReferenceRead> = [];
  execution.reads = reads;
  execution.retained = undefined;
  const namespace = execution.runtime.state.execution.namespaceStack;
  const rootContext = () => {
    const frame = execution.frame.context;
    return [
      frame.transformChains,
      frame.inheritance,
      frame.layout,
      frame.pathPrefix,
      frame.skipGeometries === true,
      frame.paintOnly || state.origin.own.paintOnly,
      frame.pointerEvents ?? state.origin.own.pointerEvents,
      frame.collectPaintGeometry,
    ];
  };
  const warningCount = runtime.state.workspace.diagnosticCollector.warnings.length;
  execution.sharedOutput = undefined;
  const slot: CompositeMemoSlot = {
    reuseChildren: (tree, artifact) => {
      const prior = previous?.contribution;
      if (
        !current?.closedContext ||
        !prior ||
        tree !== previous.declarations ||
        state.parent.type !== 'root' ||
        captureProvenance ||
        reads.length ||
        previous.referenceReads.length ||
        next.roots.size ||
        next.pages.size ||
        prior.diagnostics.length ||
        runtime.state.workspace.diagnosticCollector.warnings.length !== warningCount ||
        !jsonStructuralEquals(rootContext(), current.closedContext) ||
        prior.bindings.some(binding => namespace.hasLocalName(binding.id))
      )
        return false;
      // ⚡闭合页组成的根输出不再逐页登记；作者回调、memo 和本轮 artifact 仍独立提交
      const publication =
        artifact === undefined && prior.output.artifacts.length === 0
          ? prior
          : {
              ...prior,
              output: { ...prior.output, artifacts: artifact === undefined ? [] : [artifact] },
            };
      materializeWeaveContribution(execution.runtime, rootExecutor.output, publication);
      candidate.stage = current;
      execution.sharedOutput = publication;
      return true;
    },
    memo: candidate.memo,
    declarations: candidate.declarations,
    checkOutputOwner: (id: string) => {
      let ids = addressed.get(entry);
      if (!ids) addressed.set(entry, (ids = new Set()));
      ids.add(id);
    },
  };
  execution.bindings = namespace.captureFrameChanges(() =>
    namespace.observeReferences(
      (name, referenceEntry, kind) => reads.push({ name, entry: referenceEntry, kind, readiness: 'prepare' }),
      () =>
        namespace.withProducer(entry, () => {
          execution.semanticOwner = execution.executor.compileChild(
            state.origin.own,
            path.at(-1) as number,
            execution.frame,
            {
              isRoot: state.parent.type === 'root',
              authoredInput: { source: state.origin.own, sourcePath: path, bindings: state.bindings ?? [] },
              memoSlot: slot,
            },
          );
        }),
    ),
  );
  if (slot.closedChildren && state.parent.type === 'root' && !captureProvenance && !reads.length)
    next.closedContext = rootContext();
  candidate.memo = slot.memo;
  candidate.declarations = slot.declarations;
};

/** 执行条目输出阶段，完成延迟路径回填与贡献落盘 */
const executeOutputPhase = (run: WeaveExecutionRuntime, entry: WeaveEntry): void => {
  const {
    context: { runtime, transaction, paths, recordComputed, writeContribution },
    selection: { canReuse },
    executions,
    queue,
  } = run;
  const composer = runtime.state.execution.scopeTransformComposer;
  const tracker = runtime.state.execution.provenanceTracker;
  const path = paths.get(entry)!;
  const index = path.at(-1) as number;

  queue.require(prepareTaskAddress(entry));
  const execution = executions.get(entry)!;

  if (entry.type === 'composite') {
    if (execution.retained !== undefined) {
      const retainedContribution = execution.retained;
      const outputReads = transaction
        .readState(entry)
        .referenceReads.filter(read => read.readiness === 'output' && read.entry?.producer !== entry);
      const valid =
        contextMatches(run, entry, true) &&
        matchWeaveReferences(outputReads, {
          lookupReference: name => lookupWeaveReference(run, entry, name, true),
        });
      for (const field of Object.values(execution.frame.state)) field.length = 0;
      if (valid) {
        const state = transaction.readState(entry);
        const parent = execution.frame.context.compileOwner;
        execution.semanticOwner =
          parent === undefined
            ? undefined
            : tracker?.createOwner(state.origin.own, index, parent, false, namespaceOf(run, entry));
        appendWeaveOutput(
          execution.frame.state,
          materializeWeaveOutput(
            execution.runtime,
            execution.executor.output,
            retainedContribution,
            execution.semanticOwner,
          ),
        );
      } else {
        executeComposite(run, entry, execution);
      }
    }
    const parent = transaction.readState(entry).parent;
    if (parent.type !== 'root') {
      requireWeaveProjection(run, parent);
      const steps = scopeFacts(run, parent);
      const preliminary = steps.preparation.preliminaryTransforms;
      const post =
        preliminary === undefined
          ? steps.transforms
          : steps.transforms.slice(0, steps.transforms.length - preliminary.length);
      for (const geometry of execution.frame.state.publications) {
        const projected = projectPublishedReference(geometry, steps.context.transformChains, post);
        execution.runtime.state.execution.namespaceStack.replacePublishedGeometry(geometry, projected);
      }
      for (const deferred of execution.frame.state.paths)
        deferred.scopeChain = composer.insert(deferred.scopeChain, steps.context.transformChains.length, post);
    }
  }

  if (entry.type === 'scope') {
    requireWeaveProjection(run, entry);
    publishScheduledScope(run, entry, execution);
  }

  if (entry.type === 'path' && execution.retained === undefined) {
    const namespace = execution.runtime.state.execution.namespaceStack;
    namespace.setPhase('resolving');
    try {
      const state = transaction.readState(entry);
      const pendingPath = execution.frame.state.paths[0];
      execution.runtime.state.execution.withWarningOccurrence(pendingPath.occurrence, () =>
        namespace.withProducer(entry, () => {
          const result = executeWeavePath(execution.runtime, pendingPath, canReuse(entry) ? state : undefined);
          const target = transaction.editState(entry);
          target.resolve = result.resolve;
          target.compile = result.compile;
          recordComputed(entry, result.compile, result.reused, result.referenceReads);
          assemblePaths(execution.runtime, execution.executor.output, [pendingPath], [result.compile.value]);
        }),
      );
      execution.frame.state.paths.length = 0;
    } finally {
      namespace.setPhase('registering');
    }
  }

  if (execution.sharedOutput) {
    writeContribution(entry, { ...execution.sharedOutput, bindings: execution.bindings }, execution.reads ?? []);
    consumeEntry(run, entry);
    return;
  }

  if (entry.type === 'composite' && execution.reads !== undefined) {
    const reads = execution.reads;
    execution.runtime.state.execution.namespaceStack.observeReferences(
      (name, referenceEntry, kind) => reads.push({ name, entry: referenceEntry, kind, readiness: 'output' }),
      // ⚡调度器直接消费局部状态，只完成图元，不构造随即被丢弃的子树布局快照
      () => execution.executor.finishPrimitives(execution.frame.state),
    );
  } else if (entry.type !== 'node' || execution.frame.state.primitives.length > 1) {
    // ⚡Node 不排队延迟路径；至多一个图元无需排序，贡献捕获直接使用已组装的状态
    execution.executor.finishPrimitives(execution.frame.state);
  }

  if (entry.type !== 'scope' && execution.retained === undefined) {
    writeContribution(
      entry,
      captureWeaveContribution(
        execution.runtime,
        execution.executor.output,
        execution.frame.state,
        execution.bindings,
        entry.type === 'composite'
          ? {
              paints: runtime.state.workspace.paintRegistry.getResources(),
              clips: runtime.state.workspace.clipRegistry.getResources(),
            }
          : (transaction.readState(entry).compile?.resources ?? { paints: [], clips: [] }),
        { sourcePath: path, expansionPath: [] },
        entry.type !== 'composite',
        execution.semanticOwner,
      ),
      execution.reads ?? transaction.readState(entry).referenceReads,
    );
  }
  consumeEntry(run, entry);
};

/** 收集 Scope 子布局并完成包络投影 */
const executeProjectPhase = (run: WeaveExecutionRuntime, entry: WeaveScopeEntry): void => {
  const {
    context: { transaction },
    executions,
    queue,
  } = run;
  queue.require(prepareTaskAddress(entry));
  const execution = executions.get(entry)!;
  const steps = execution.scope!;
  if (!execution.retainedChildren)
    for (const child of transaction.readState(entry).children) {
      if (child.type === 'path') continue;
      if (child.type === 'scope') requireWeaveProjection(run, child);
      else ensureWeaveEntry(run, child);
      const includeLayouts = !steps.childFrame.context.skipGeometries;
      if (executions.has(child))
        appendExecutionOutput(
          steps.childFrame.state,
          executions.get(child)!,
          execution.executor.output,
          includeLayouts,
        );
      else appendWeaveOutput(steps.childFrame.state, layoutOf(run, child, includeLayouts), includeLayouts);
    }
  projectScheduledScope(run, entry, execution);
};

/** 执行条目准备或基础编译阶段，并核对可复用旧贡献 */
const executePreparePhase = (run: WeaveExecutionRuntime, entry: WeaveEntry): void => {
  const {
    context: { runtime, transaction, paths, recordComputed },
    selection: { canReuse, retained, pending },
  } = run;
  const tracker = runtime.state.execution.provenanceTracker;
  const path = paths.get(entry)!;
  const index = path.at(-1) as number;

  ensureWeaveDependencies(run, entry);
  const execution = initializeWeaveExecution(run, entry);
  const { executor, frame } = execution;
  const state = transaction.readState(entry);

  if (entry.type === 'scope') {
    if (prepareScheduledScope(run, entry, execution)) {
      for (const child of transaction.readState(entry).children) notifyWeaveEntry(run, child);
    }
    return;
  }

  let contribution = retained.get(entry) ?? pending.get(entry)?.check;
  const namespace = execution.runtime.state.execution.namespaceStack;
  if (contribution !== undefined && !contextMatches(run, entry, entry.type === 'path')) contribution = undefined;
  if (contribution !== undefined) {
    const prepareReads = transaction
      .readState(entry)
      .referenceReads.filter(read => read.readiness === 'prepare' && read.entry?.producer !== entry);
    if (matchWeaveReferences(prepareReads, namespace)) {
      execution.bindings = contribution.bindings;
      execution.bindingsReady = true;
      if (entry.type === 'composite') {
        execution.retained = contribution;
        // 包络只消费准备阶段的局部几何，未核对的旧绘制不进入最终输出
        frame.state.geometries.push(...contribution.output.geometries);
        frame.state.publications.push(...contribution.output.publications);
        frame.state.primitives.push(...contribution.output.primitives);
        frame.state.artifacts.push(...contribution.output.artifacts);
        return;
      }
      const outputReads = transaction
        .readState(entry)
        .referenceReads.filter(read => read.readiness === 'output' && read.entry?.producer !== entry);
      if (
        !matchWeaveReferences(outputReads, {
          lookupReference: name => lookupWeaveReference(run, entry, name, true),
        })
      )
        contribution = undefined;
    } else contribution = undefined;
  }

  if (entry.type === 'composite') {
    executeComposite(run, entry, execution);
  } else {
    const occurrence = { sourcePath: path, expansionPath: [] };
    execution.semanticOwner =
      frame.context.compileOwner === undefined
        ? undefined
        : tracker?.createOwner(
            state.origin.own as IRChild,
            index,
            frame.context.compileOwner,
            false,
            namespace.identity,
          );
    execution.bindings = namespace.captureFrameChanges(() =>
      namespace.withProducer(entry, () =>
        execution.runtime.state.execution.withWarningOccurrence(occurrence, () => {
          if (contribution !== undefined) {
            execution.retained = contribution;
            appendWeaveOutput(
              frame.state,
              materializeWeaveContribution(execution.runtime, executor.output, contribution, execution.semanticOwner),
            );
            return;
          }
          if (entry.type === 'coordinate') {
            const own = transaction.readState(entry).origin.own;
            if (frame.context.paintOnly && !frame.context.collectPaintGeometry) {
              const target = transaction.editState(entry);
              target.resolve = undefined;
              target.compile = undefined;
              execution.reads = [];
              return;
            }
            const result = executeWeaveCoordinate(
              execution.runtime,
              own,
              frame.context,
              canReuse(entry) ? transaction.readState(entry) : undefined,
            );
            const target = transaction.editState(entry);
            target.resolve = result.resolve;
            target.compile = result.compile;
            recordComputed(entry, result.compile, result.reused, result.referenceReads);
            assembleCoordinate(execution.runtime, own, index, frame, result.compile.value);
          } else if (entry.type === 'node') {
            const own = transaction.readState(entry).origin.own;
            const result = executeWeaveNode(
              execution.runtime,
              own,
              path,
              frame.context,
              canReuse(entry) ? transaction.readState(entry) : undefined,
            );
            const target = transaction.editState(entry);
            target.resolve = result.resolve;
            target.compile = result.compile;
            recordComputed(entry, result.compile, result.reused, result.referenceReads);
            assembleNode(
              { runtime: execution.runtime, output: executor.output },
              { ir: own, irPath: path, semanticOwner: execution.semanticOwner },
              frame,
              result.compile.value,
            );
          } else {
            queuePathChild(
              { runtime: execution.runtime, output: executor.output },
              transaction.readState(entry).origin.own,
              frame,
              { index, occurrence, semanticOwner: execution.semanticOwner },
            );
          }
        }),
      ),
    );
  }
  execution.bindingsReady = true;
};

/** 分发队列中的单个任务阶段 */
const executeScheduledTask = (run: WeaveExecutionRuntime, task: WeaveTaskAddress): void => {
  if (task.phase === 'output') {
    executeOutputPhase(run, task.entry);
    return;
  }
  if (task.entry.type === 'scope' && task.phase === 'project') {
    executeProjectPhase(run, task.entry);
    return;
  }
  executePreparePhase(run, task.entry);
};

/** 执行已选择的候选任务，首屏与更新共用条目计算和组装 */
export const executeWeaveCompilation = <TComposite extends AnyCompositeDefinition>(
  executionContext: WeaveExecutionContext,
  selection: WeaveExecutionSelection,
) => {
  const { source, runtime, root, names } = executionContext;
  const { retained, pending } = selection;
  const isolatedScope =
    pending.size === 1 && retained.size === 0 && !executionContext.indexesChanged && !executionContext.captureProvenance
      ? pending.keys().next().value
      : undefined;
  // ⚡直接变化的子项已在本批请求中，查询父级就绪时无需遍历兄弟寻找它
  const initialEntry = pending.size === 1 ? pending.keys().next().value : undefined;
  const initialParent = initialEntry?.current?.parent;
  const layoutParent =
    initialEntry !== undefined &&
    initialParent?.type === 'scope' &&
    initialParent.current?.dependencies.has(initialEntry)
      ? initialParent
      : undefined;

  const namespaces = new Map<WeaveRoot | WeaveScopeEntry, CompileNamespaceKey>();
  namespaces.set(root, runtime.state.execution.namespaceStack.identity);
  const rootExecutor = new CompileElementExecutor(source.children, runtime, {
    compileSubtree: assembleCompileSubtree,
    // ⚡Scene 根输出不消费父布局占位，跳过逐层传播；独立 Composite 测量仍按需开启
    skipAllocation: true,
    skipRootGeometries: true,
  });
  const initialFrame = rootExecutor.createRootRuntime();
  const rootFrame = { ...initialFrame, context: { ...initialFrame.context, compositeInput: undefined } };

  const runRef: { current?: WeaveExecutionRuntime } = {};
  const queue = new WeaveTaskQueue(
    task => executeScheduledTask(runRef.current!, task),
    task => notifyWeaveConsumers(runRef.current!, task),
  );
  const run: WeaveExecutionRuntime = {
    context: executionContext,
    selection,
    isolatedScope,
    layoutParent,
    rootExecutor,
    rootFrame,
    scopeIds: createIdAllocator('compile/scope'),
    executions: new Map(),
    namespaces,
    owners: new Map(),
    assembled: new Map(),
    changedOutputs: new Set(),
    checking: new Set(),
    checked: new Set(),
    previousCandidates: new Map(),
    addressed: new Map(),
    queue,
  };
  runRef.current = run;

  for (const entry of pending.keys()) {
    queue.request(prepareTaskAddress(entry));
    queue.request(outputTaskAddress(entry));
  }
  queue.flush();
  // 首屏已为每个作者请求输出；只有局部更新可能为依赖临时准备未请求输出的条目
  if (root.current !== null) {
    for (const entry of run.executions.keys()) queue.require(outputTaskAddress(entry));
    queue.flush();
  }
  // 校验时所有作者的候选输出都已就绪，不让任务执行顺序决定同名遮蔽
  for (const [entry, ids] of run.addressed)
    for (const id of ids) {
      if (names.shadowsOutput(entry, id))
        throw createContractViolationError('output id belongs to another author: ' + id);
    }
  collectDeclarationsIfChanged(run);
  const blocks = collectWeaveRootBlocks(executionContext, run.executions.keys(), rootFrame.state, entry =>
    appendWeaveOutput(rootFrame.state, outputOf(run, entry)),
  );
  if (pending.size !== 0) throw createExecutionInvariantError('Weave computations did not reach output readiness');
  return finalizeSceneCompilation<TComposite>(
    source,
    runtime,
    blocks ?? rootExecutor.finishDrawing(rootFrame.state),
    executionContext.capture,
  );
};
