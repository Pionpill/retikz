import type { IRScope } from '@retikz/core';
import { selectCompositeInputScope } from '@retikz/core';
import { compareProperties, jsonStructuralEquals } from '@retikz/foundation';

import { createExecutionInvariantError, prepareScopeExecution } from '../../execute';
import type { CompileElementExecutor, CompileOwnerKey } from '../../execute';
import { executeWeaveScope, isLocalPolyline, resolveWeaveScope } from '../element';
import type { WeaveEntry, WeaveReferenceRead, WeaveScopeEntry } from '../shared';
import type { WeaveTransaction } from '../state';
import type { WeaveAssembledOutput, WeaveElementExecution, WeaveExecutionContext } from './types';

// 局部端点和偏移各不超过 2^52 时，整数平移及其反投影不会丢失精度
const exactComponent = (value: number) =>
  Number.isInteger(value) && !Object.is(value, -0) && Math.abs(value) <= 2 ** 52;
const exactPlacement = (scope: Omit<IRScope, 'children'>) =>
  (scope.position === undefined || (Array.isArray(scope.position) && scope.position.every(exactComponent))) &&
  (!scope.transforms?.length ||
    (scope.position === undefined &&
      scope.transforms.length === 1 &&
      scope.transforms[0].kind === 'translate' &&
      exactComponent(scope.transforms[0].x) &&
      exactComponent(scope.transforms[0].y)));

/** 准备 Scope 子执行环境，返回是否需要通知子项重新检查上下文 */
export const prepareScheduledScope = (
  entry: WeaveScopeEntry,
  execution: WeaveElementExecution,
  { transaction, paths, runtime }: Pick<WeaveExecutionContext, 'transaction' | 'paths' | 'runtime'>,
  ownerOf: (entry: WeaveScopeEntry) => CompileOwnerKey | undefined,
  canReuse: (entry: WeaveEntry) => boolean,
  isolatedEdit: boolean,
  contextMatches: (entry: WeaveEntry, finalParent: boolean, inheritance: boolean) => boolean,
): boolean => {
  const { frame, executor } = execution;
  const path = paths.get(entry)!;
  const index = path.at(-1) as number;
  const own = transaction.readState(entry).origin.own;
  const owner = ownerOf(entry);

  const scopeFrame = {
    ...frame,
    context: {
      ...frame.context,
      compositeInput:
        frame.context.compositeInput === undefined
          ? undefined
          : selectCompositeInputScope(frame.context.compositeInput, ['children', index]),
    },
  };
  const warningCount = runtime.state.workspace.diagnosticCollector.warnings.length;
  const canon = resolveWeaveScope(
    execution.runtime,
    own,
    path,
    scopeFrame.context,
    canReuse(entry) ? transaction.readState(entry) : undefined,
  );
  const previous = entry.current;
  const snapshot = previous?.publishedChildren;
  let selected: typeof snapshot;
  let moved = false;
  if (
    isolatedEdit &&
    snapshot &&
    snapshot.entries === transaction.readState(entry).children &&
    !previous.referenceReads.length &&
    canReuse(entry) &&
    contextMatches(entry, false, false) &&
    compareProperties(previous.resolve?.value.inheritance, canon.inheritance, { depth: 2 })
  ) {
    const { clip: oldClip, ...oldProps } = previous.origin.own;
    const { clip, ...props } = own;
    // ⚡子贡献写入时会使快照失效；只改裁剪无需再逐项比较或复制 children
    if (clip !== oldClip && jsonStructuralEquals(oldProps, props)) selected = snapshot;
    else if (snapshot.localPlacement && clip === oldClip && exactPlacement(own)) {
      const { position: _oldPosition, transforms: _oldTransforms, ...oldRest } = oldProps;
      const { position: _position, transforms: _transforms, ...rest } = props;
      if (jsonStructuralEquals(oldRest, rest)) {
        moved = true;
        selected = snapshot;
      }
    }
  }
  const scopeReads: Array<WeaveReferenceRead> = [];
  execution.scopeReads = scopeReads;
  execution.scope = execution.runtime.state.execution.namespaceStack.observeReferences(
    (name, referenceEntry, kind) => scopeReads.push({ name, entry: referenceEntry, kind, readiness: 'prepare' }),
    () =>
      prepareScopeExecution(
        execution.runtime,
        executor.output,
        {
          compileChildren: () => {
            throw createExecutionInvariantError('Authored Scope cannot traverse children during update');
          },
        },
        { ...own, children: [] },
        index,
        scopeFrame,
        {
          semanticOwner: owner,
          resolvedScope: canon,
          selectChildren:
            selected &&
            (preparation => {
              if (
                scopeReads.length ||
                (!moved &&
                  !compareProperties(
                    previous?.compile?.context.preparation.preliminaryTransforms,
                    preparation.preliminaryTransforms,
                    { depth: 2 },
                  ))
              )
                return;
              execution.retainedChildren = true;
              return selected.state;
            }),
        },
      ),
  );
  execution.scopeDiagnostics = runtime.state.workspace.diagnosticCollector.warnings.slice(warningCount);

  if (execution.retainedChildren) return false;
  return (
    previous?.origin.own.paintOnly !== own.paintOnly ||
    (!!execution.scope.childFrame.context.paintOnly &&
      !!previous?.compile?.context.preparation.positionTarget !== !!execution.scope.preparation.positionTarget) ||
    !contextMatches(entry, false, false) ||
    !compareProperties(entry.current?.resolve?.value.inheritance, execution.scope.childFrame.context.inheritance, {
      depth: 2,
    }) ||
    !compareProperties(
      entry.current?.compile?.context.preparation.preliminaryTransforms,
      execution.scope.preparation.preliminaryTransforms,
      { depth: 2 },
    )
  );
};

/** 子布局就绪后计算并投影 Scope，把结果留给输出阶段 */
export const projectScheduledScope = (
  entry: WeaveScopeEntry,
  execution: WeaveElementExecution,
  transaction: WeaveTransaction,
  canReuse: (entry: WeaveEntry) => boolean,
): void => {
  const steps = execution.scope!;
  const state = transaction.readState(entry);
  const result = executeWeaveScope(
    execution.runtime,
    state.origin.own,
    execution.frame.context,
    steps,
    execution.scopeDiagnostics ?? [],
    execution.scopeReads ?? [],
    canReuse(entry) ? state : undefined,
  );
  execution.scopeResult = result;
  steps.project(result.compile.value);
};

/** 投影就绪后发布子图元和分组诊断，不重写已经确定的包络 */
export const publishScheduledScope = (
  entry: WeaveScopeEntry,
  execution: WeaveElementExecution,
  {
    transaction,
    runtime,
    recordComputed,
    captureProvenance,
  }: Pick<WeaveExecutionContext, 'transaction' | 'runtime' | 'recordComputed' | 'captureProvenance'>,
  rootExecutor: CompileElementExecutor,
  outputOf: (entry: WeaveEntry) => WeaveAssembledOutput,
): void => {
  const steps = execution.scope!;
  const state = transaction.editState(entry);
  if (!execution.retainedChildren) {
    // 包络已完成；此后只替换输出收集，不改变其布局事实
    steps.childFrame.state.primitives.length = 0;
    steps.childFrame.state.bounds.length = 0;
    steps.childFrame.state.allocations.length = 0;
    steps.childFrame.state.alignmentGuides.length = 0;
    for (const child of transaction.readState(entry).children) {
      const childState = outputOf(child);
      steps.childFrame.state.primitives.push(...childState.primitives);
      steps.childFrame.state.bounds.push(...childState.bounds);
      steps.childFrame.state.allocations.push(...childState.allocations);
      steps.childFrame.state.alignmentGuides.push(...childState.alignmentGuides);
      for (const primitive of childState.primitives) {
        if (primitive.type === 'path-placeholder') continue;
        const zIndex = rootExecutor.output.zIndexMap.get(primitive);
        if (zIndex !== undefined) execution.executor.output.zIndexMap.set(primitive, zIndex);
      }
    }
    let localPlacement = exactPlacement(state.origin.own);
    const closed =
      (state.origin.own.clip !== undefined || localPlacement) &&
      state.parent.type === 'root' &&
      !captureProvenance &&
      state.children.length > 0 &&
      state.children.every(child => {
        if (child.type !== 'node' && child.type !== 'path') return false;
        const leaf = transaction.readState(child);
        const contribution = leaf.contribution;
        if (
          !contribution ||
          leaf.referenceReads.length ||
          contribution.bindings.length ||
          contribution.resources.paints.length ||
          contribution.resources.clips.length ||
          contribution.diagnostics.length
        )
          return false;
        if (child.type === 'node') {
          localPlacement &&= Array.isArray(transaction.readState(child).resolve?.value.layout.position);
          return localPlacement || state.origin.own.clip !== undefined;
        }
        const resolved = transaction.readState(child).resolve?.value;
        return localPlacement && !!resolved && isLocalPolyline(resolved, exactComponent);
      });
    state.publishedChildren = closed
      ? { entries: state.children, state: steps.childFrame.state, localPlacement }
      : undefined;
  }
  steps.paths();
  steps.dispose();
  const warnings = runtime.state.workspace.diagnosticCollector.warnings;
  const warningCount = warnings.length;
  steps.publish();
  const outputDiagnostics = warnings.slice(warningCount);
  const result = execution.scopeResult!;
  state.resolve = result.resolve;
  state.compile = { ...result.compile, value: steps.compiled, outputDiagnostics };
  recordComputed(
    entry,
    { ...result.compile, outputDiagnostics, value: steps.compiled },
    result.reused,
    result.referenceReads,
  );
};
