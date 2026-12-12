import {
  projectLayoutWithTransform,
  projectPublishedReference,
  registerFatalProbeError,
  selectCompositeInputScope,
} from '@retikz/core';
import { compareProperties } from '@retikz/foundation';

import { RetikzReconcilerError, RetikzReconcilerErrorCode } from '../../error';
import type {
  CompileNamespaceKey,
  CompileOwnerKey,
  CompileRuntime,
  NamespaceEntry,
  SubtreeCompileContext,
} from '../../execute';
import {
  needsScopeEnvelope,
  assembleCompileSubtree,
  CompileElementExecutor,
  createDuplicateWarning,
  NamespaceStack,
} from '../../execute';
import type { WeaveEntry, WeaveRoot, WeaveScopeEntry } from '../shared';
import { ancestorsOf, ensureWeaveEntry, requireWeaveProjection } from './dependency';
import { prepareTaskAddress } from './task';
import type { WeaveElementExecution, WeaveExecutionRuntime } from './types';

/** 将发布时的初步世界几何投影到消费者当前可见的闭合 Scope */
const projectBinding = (
  run: WeaveExecutionRuntime,
  entry: NamespaceEntry,
  producer: WeaveEntry,
  consumer: WeaveEntry,
  closed: boolean,
): NamespaceEntry => {
  let geometry = entry.geometry;
  const consumerAncestors = ancestorsOf(run, consumer);
  for (const scope of ancestorsOf(run, producer)) {
    if (consumerAncestors.includes(scope) && !(closed && consumerAncestors[0] === scope)) continue;
    requireWeaveProjection(run, scope);
    const steps = scopeFacts(run, scope);
    const preliminary = steps.preparation.preliminaryTransforms;
    const post =
      preliminary === undefined
        ? steps.transforms
        : steps.transforms.slice(0, steps.transforms.length - preliminary.length);
    geometry = projectPublishedReference(geometry, steps.context.transformChains, post);
  }
  return { ...entry, geometry };
};

/** ⚡只跳过本批已重新编译且未发布名称的连续实例；保留的贡献在 output 阶段仍可能重新编译 */
const previousCandidate = (run: WeaveExecutionRuntime, index: number, entry: WeaveEntry): number => {
  const { previousCandidates, executions } = run;
  const previous = previousCandidates.get(index);
  if (previous !== undefined) return previous;
  const execution = executions.get(entry);
  if (!execution?.bindingsReady || execution.retained !== undefined || execution.bindings.length !== 0) return index;
  const candidate = previousCandidates.get(index - 1) ?? index - 1;
  previousCandidates.set(index, candidate);
  return candidate;
};

/** ⚡仅在真实读取点反查尚可能变化的上游，不预遍历消费者闭包 */
export const namespaceOf = (run: WeaveExecutionRuntime, entry: WeaveEntry): CompileNamespaceKey => {
  const owner = run.context.names.namespaceOf(entry);
  let identity = run.namespaces.get(owner);
  if (identity === undefined) {
    identity = {} as CompileNamespaceKey;
    run.namespaces.set(owner, identity);
  }
  return identity;
};

/** 获取或创建 Scope 在本批中的编译溯源归属 */
export const ownerOf = (run: WeaveExecutionRuntime, entry: WeaveScopeEntry): CompileOwnerKey | undefined => {
  const tracker = run.context.runtime.state.execution.provenanceTracker;
  if (tracker === undefined) return;
  let owner = run.owners.get(entry);
  if (owner === undefined) {
    const state = run.context.transaction.readState(entry);
    const parent = state.parent.type === 'root' ? tracker.root : ownerOf(run, state.parent)!;
    owner = tracker.createOwner(
      { ...state.origin.own, children: [] },
      run.context.paths.get(entry)!.at(-1) as number,
      parent,
      false,
      namespaceOf(run, entry),
    );
    run.owners.set(entry, owner);
  }
  return owner;
};

/** 从父级稳定事实取得环境，只为计算或必要 Scope 输出建立上下文 */
export const contextOf = (run: WeaveExecutionRuntime, parent: WeaveRoot | WeaveScopeEntry): SubtreeCompileContext => {
  if (parent.type === 'root') return run.rootFrame.context;
  const execution = run.executions.get(parent);
  if (execution?.scope !== undefined) return execution.scope.childFrame.context;
  const { transaction, paths, runtime } = run.context;
  const composer = runtime.state.execution.scopeTransformComposer;
  const state = transaction.readState(parent);
  const outer = contextOf(run, state.parent);
  const transforms = state.compile?.context.preparation.preliminaryTransforms;
  const needsEnvelope = needsScopeEnvelope(state.origin.own, state.compile!.context.preparation, outer);
  return {
    ...outer,
    pointerEvents: undefined,
    paintOnly: (outer.paintOnly || state.origin.own.paintOnly) && 'group',
    collectPaintGeometry:
      !!(outer.paintOnly || state.origin.own.paintOnly) && (outer.collectPaintGeometry || needsEnvelope),
    skipGeometries: outer.skipGeometries === true && !needsEnvelope,
    inheritance: state.resolve!.value.inheritance,
    pathPrefix: paths.get(parent)!,
    compileOwner: ownerOf(run, parent),
    compositeInput:
      outer.compositeInput === undefined
        ? undefined
        : selectCompositeInputScope(outer.compositeInput, ['children', paths.get(parent)!.at(-1) as number]),
    transformChains:
      transforms === undefined ? outer.transformChains : composer.append(outer.transformChains, transforms),
  };
};

/** 读取 Scope 当前批次或候选事务中的有效准备与布局事实 */
export const scopeFacts = (run: WeaveExecutionRuntime, entry: WeaveScopeEntry) => {
  const scope = run.executions.get(entry)?.scope;
  const current = run.context.transaction.readState(entry);
  return {
    compiled: (scope?.compiled ?? current.compile?.value)!,
    preparation: (scope?.preparation ?? current.compile?.context.preparation)!,
    transforms: (scope?.transforms ?? current.compile?.value.layout.overall.transforms)!,
    context: run.executions.get(entry)?.frame.context ?? contextOf(run, current.parent),
  };
};

/** 贡献携带局部输出，作用域输入变化时交回阶段级 prepared 比较；⚡数值变换链只展开到标量字段 */
export const contextMatches = (
  run: WeaveExecutionRuntime,
  entry: WeaveEntry,
  finalParent = false,
  inheritance = true,
): boolean => {
  const { transaction } = run.context;
  if (
    inheritance &&
    !compareProperties(entry.current?.origin.context, run.executions.get(entry)!.frame.context.inheritance, {
      depth: 2,
    })
  )
    return false;
  const ancestors = ancestorsOf(run, entry);
  for (const [index, ancestor] of ancestors.entries()) {
    if (ancestor.current?.origin.own.paintOnly !== transaction.readState(ancestor).origin.own.paintOnly) return false;
    ensureWeaveEntry(run, ancestor);
    const facts = scopeFacts(run, ancestor);
    if (
      (facts.context.paintOnly || transaction.readState(ancestor).origin.own.paintOnly) &&
      !!ancestor.current?.compile?.context.preparation.positionTarget !== !!facts.preparation.positionTarget
    )
      return false;
    if (
      !compareProperties(
        ancestor.current?.compile?.context.preparation.preliminaryTransforms,
        facts.preparation.preliminaryTransforms,
        { depth: 2 },
      )
    )
      return false;
    if (finalParent && index === 0) {
      requireWeaveProjection(run, ancestor);
      if (
        !compareProperties(
          ancestor.current?.compile?.value.layout.overall.transforms,
          scopeFacts(run, ancestor).transforms,
          {
            depth: 2,
          },
        )
      )
        return false;
    }
  }
  return true;
};

/** 按声明或闭合可见性查找外部几何引用，并投影到消费者所在世界坐标 */
export const lookupWeaveReference = (
  run: WeaveExecutionRuntime,
  consumer: WeaveEntry,
  name: string,
  closed: boolean,
): NamespaceEntry | undefined => {
  const {
    context: { names, runtime },
    executions,
    queue,
  } = run;
  const composer = runtime.state.execution.scopeTransformComposer;
  const binding = names.lookup(
    { consumer, name, visibility: closed ? 'closed' : 'declaration' },
    entry => {
      if (entry === consumer) return executions.get(entry)?.bindings ?? [];
      ensureWeaveEntry(run, entry);
      if (executions.has(entry) && !executions.get(entry)!.bindingsReady) queue.require(prepareTaskAddress(entry));
      return executions.get(entry)?.bindings ?? entry.current?.contribution?.bindings ?? [];
    },
    false,
    (index, entry) => previousCandidate(run, index, entry),
  );
  if (binding === undefined) return;
  const producer = binding.entry;
  if (producer.type === 'scope' && ancestorsOf(run, consumer).includes(producer)) {
    const error = new RetikzReconcilerError(
      RetikzReconcilerErrorCode.Compile,
      `Geometry reference cannot target ancestor Scope '${name}'`,
    );
    registerFatalProbeError(error);
    throw error;
  }
  if (producer.type === 'scope') {
    requireWeaveProjection(run, producer);
    const facts = scopeFacts(run, producer);
    const compiled = facts.compiled;
    const intrinsic = {
      shape: compiled.shape,
      boundary: compiled.boundary,
      geometry: compiled.layout.overall.geometry,
    };
    const geometry = projectLayoutWithTransform(
      intrinsic,
      composer.resolve(composer.append(facts.context.transformChains, compiled.layout.overall.transforms)),
    );
    return projectBinding(
      run,
      { producer, state: 'resolved', scopeId: producer.scopeId, irPath: binding.path, geometry },
      producer,
      consumer,
      closed,
    );
  }
  ensureWeaveEntry(run, producer);
  if (executions.has(producer) && !executions.get(producer)!.bindingsReady) queue.require(prepareTaskAddress(producer));
  const published =
    binding.generated ??
    (executions.get(producer)?.bindings ?? producer.current?.contribution?.bindings ?? []).find(
      change => change.id === name,
    );
  return published === undefined ? undefined : projectBinding(run, published.entry, producer, consumer, closed);
};

/** 为条目初始化本批独立执行环境与命名空间栈 */
export const initializeWeaveExecution = (run: WeaveExecutionRuntime, entry: WeaveEntry): WeaveElementExecution => {
  const existing = run.executions.get(entry);
  if (existing !== undefined) return existing;
  const {
    context: { runtime, transaction, names },
    selection: { pending },
    namespaces,
    scopeIds,
    queue,
  } = run;
  const composer = runtime.state.execution.scopeTransformComposer;
  const parent = transaction.readState(entry).parent;
  if (parent.type !== 'root' && pending.has(parent)) queue.require(prepareTaskAddress(parent));
  const parentContext = contextOf(run, parent);
  const state = transaction.editState(entry);
  state.origin = { ...state.origin, context: parentContext.inheritance };
  const namespaceOwner = names.namespaceOf(entry);
  let identity = namespaces.get(namespaceOwner);
  if (identity === undefined) {
    identity = {} as CompileNamespaceKey;
    namespaces.set(namespaceOwner, identity);
  }
  const namespace: NamespaceStack = new NamespaceStack(
    {
      rootIdentity: identity,
      lookupExternal: name =>
        lookupWeaveReference(run, entry, name, namespace.isResolving && namespace.scopeDepth === 0),
      onDuplicate: info => {
        if (info.frameDepth === 0) return;
        const outerDepth = ancestorsOf(run, entry).filter(
          scope => transaction.readState(scope).origin.own.localNamespace,
        ).length;
        runtime.state.workspace.diagnosticCollector.collect(
          createDuplicateWarning({ ...info, frameDepth: info.frameDepth + outerDepth }),
        );
      },
    },
    scopeIds,
  );
  const candidate: CompileRuntime = {
    ...runtime,
    state: { ...runtime.state, execution: { ...runtime.state.execution, namespaceStack: namespace } },
  };
  const executor = new CompileElementExecutor([], candidate, { compileSubtree: assembleCompileSubtree });
  let chains = parentContext.transformChains;
  if (entry.type === 'path' && parent.type !== 'root') {
    requireWeaveProjection(run, parent);
    const facts = scopeFacts(run, parent);
    chains = composer.append(facts.context.transformChains, facts.transforms);
  }
  const frame = {
    context: {
      ...parentContext,
      transformChains: chains,
      skipGeometries: entry.type === 'scope' && parentContext.skipGeometries,
    },
    state: executor.createRootRuntime().state,
  };
  const execution = { runtime: candidate, executor, frame, bindings: [] };
  run.executions.set(entry, execution);
  return execution;
};
