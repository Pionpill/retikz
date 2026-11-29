import type {
  CanonicalTheme,
  CompositeBoundChild,
  CompositeCompileChild,
  CompositeCompileContext,
  CompositeRuntimeInputContext,
  IRChild,
  IRScopeProps,
} from '@retikz/core';
import {
  captureCompositeInputScope,
  createContractViolationError,
  naturalLayoutProposal,
  resolveTheme,
  selectCompositeInputScope,
} from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import { formatPropertyPath } from '@retikz/foundation';

import type { SubtreeCompileRuntime } from '../subtree';
import { raiseLayoutChildFailure } from './failure';
import { createCompositeBoundChild, createCompositeReplayChild, createCompositeScopeChild } from './handle';
import { createCompositeMeasurementMethods } from './measurement';
import type { CompositeProbeSequence } from './measurement';
import type { CompositeProbeContext } from './probe';

/** 装配一次 Composite 作者回调的环境，派生主题共享句柄与探测序号 */
export const createCompositeCallbackContext = (
  child: Extract<IRChild, { namespace: string }>,
  frame: SubtreeCompileRuntime,
  compositeIrPath: PropertyPath,
  probeContext: CompositeProbeContext,
  evaluation: CompositeCompileContext['evaluation'],
  canPatch = false,
) => {
  const { runtime, owner } = probeContext;
  const sourceInputs = frame.context.compositeInput ?? { source: child, bindings: [] };
  const authoredChildren = new Map<string, CompositeBoundChild>();
  const runtimeInputContext: CompositeRuntimeInputContext = Object.freeze({
    runtimeInput: sourceInputs.bindings.find(input => input.path.length === 0)?.input,
    selectSourceChild: path => {
      const pathKey = JSON.stringify(path);
      const existing = authoredChildren.get(pathKey);
      if (existing !== undefined) return existing;

      const selected = createCompositeBoundChild(
        runtime.state.composite,
        owner,
        selectCompositeInputScope(sourceInputs, path),
      );
      authoredChildren.set(pathKey, selected);

      return selected;
    },
    bindChild: (nextChild, inputs) =>
      createCompositeBoundChild(runtime.state.composite, owner, captureCompositeInputScope(nextChild, inputs)),
  });

  /** 当前作者回调的探测序号，所有派生主题共用 */
  const probeSequence: CompositeProbeSequence = { index: 0 };
  /** 装配继承指定主题的作者能力视图 */
  const createLayoutContext = (
    theme: CanonicalTheme,
    themes: ReadonlyArray<NonNullable<IRScopeProps['theme']>> = [],
  ): CompositeCompileContext => ({
    ...runtimeInputContext,
    canPatch,
    keyed: (key, output) => {
      const handle = Object.freeze({}) as CompositeCompileChild;
      (owner.keys ??= new WeakMap()).set(handle, { key, child: output });
      return handle;
    },
    theme,
    withTheme: override =>
      createLayoutContext(
        resolveTheme(
          theme,
          override,
          formatPropertyPath([...compositeIrPath, 'theme']),
          runtime.context.registries.themeRegistry,
        ),
        [...themes, override],
      ),
    /** 复用入口已校验并冻结的提案，派生主题不改变布局约束 */
    proposal: frame.context.layout?.childProposal ?? naturalLayoutProposal,
    evaluation: { ...evaluation },
    ...createCompositeMeasurementMethods(probeContext, frame, probeSequence, theme, themes),
    resolvePathTargets: (result, query) => {
      const entry = runtime.state.composite.layoutResults.get(result);
      if (entry === undefined || entry.owner !== owner)
        throw createContractViolationError(`${owner.label} target query requires a layout result from this callback.`);
      return entry.resolvePathTargets(query);
    },
    warn: (code, message, subPath) =>
      runtime.state.workspace.diagnosticCollector.collect({
        code,
        message,
        path: subPath === undefined || subPath.length === 0 ? compositeIrPath : [...compositeIrPath, ...subPath],
      }),
    replay: (layoutResult, wrapper) =>
      createCompositeReplayChild(runtime.state.composite, owner, layoutResult, wrapper),
    raise: failure => raiseLayoutChildFailure(runtime.state.composite.failures, owner, failure),
    createScope: (props, children) => createCompositeScopeChild(runtime.state.composite, owner, props, children),
  });
  return createLayoutContext;
};
