import type {
  CompositeBoundChild,
  CompositeContextKey,
  CompositeCompileChild,
  CompositeCompileContext,
  CompositeEvaluation,
  CompositeRuntimeInputContext,
  IRComposite,
  IRScopeProps,
} from '@retikz/core';
import {
  assertCompositeContextKey,
  captureCompositeInputScope,
  createContractViolationError,
  naturalLayoutProposal,
  resolveScopeInheritance,
  selectCompositeInputScope,
} from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import { encodePropertyPath, readPropertyPath } from '@retikz/foundation';

import type { ProvidedInputs } from '../../runtime';
import { readBinding } from '../../runtime';
import type { SubtreeCompileRuntime } from '../subtree';
import { raiseLayoutChildFailure } from './failure';
import {
  createCompositeBoundChild,
  createCompositeReplayChild,
  createCompositeScopeChild,
  readCompositeChild,
} from './handle';
import { createCompositeMeasurementMethods } from './measurement';
import type { CompositeProbeSequence } from './measurement';
import type { CompositeProbeContext } from './probe';

/** 装配一次 Composite 作者回调的环境，派生作用域共享句柄与探测序号 */
export const createCompositeCallbackContext = (
  child: IRComposite,
  frame: SubtreeCompileRuntime,
  compositeIrPath: PropertyPath,
  probeContext: CompositeProbeContext,
  evaluation: CompositeEvaluation,
  canPatch = false,
) => {
  const { runtime, owner } = probeContext;
  const sourceInputs = frame.context.compositeInput ?? { source: child, bindings: [] };
  const authoredChildren = new Map<string, CompositeBoundChild>();
  const sameChildKind = (original: unknown, generated: unknown): boolean => {
    const authored = readCompositeChild(owner.label, original, 'transfer source');
    const target = readCompositeChild(owner.label, generated, 'transfer target');
    return (
      authored.type === target.type &&
      ('namespace' in authored ? authored.namespace : undefined) ===
        ('namespace' in target ? target.namespace : undefined)
    );
  };
  const runtimeInputContext: CompositeRuntimeInputContext = {
    runtimeInput: sourceInputs.bindings.find(input => input.path.length === 0)?.input,
    selectSourceChild: path => {
      const pathKey = encodePropertyPath(path);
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
    transferChild: (nextChild, slots) => {
      const transferred = new Set<string>();
      const inputs = slots.flatMap(({ from, to }) => {
        const selected = selectCompositeInputScope(sourceInputs, from);
        if (!sameChildKind(selected.source, readPropertyPath(nextChild, to)))
          throw createContractViolationError('Transferred slots must reference corresponding children.');
        return selected.bindings.map(binding => {
          const key = encodePropertyPath([...from, ...binding.path]);
          if (transferred.has(key))
            throw createContractViolationError('An authored input cannot be transferred to two slots.');
          transferred.add(key);
          const path = [...to, ...binding.path];
          if (!sameChildKind(readPropertyPath(selected.source, binding.path), readPropertyPath(nextChild, path)))
            throw createContractViolationError('Transferred inputs must retain their composite provider.');
          return { path, input: binding.input };
        });
      });
      return createCompositeBoundChild(runtime.state.composite, owner, captureCompositeInputScope(nextChild, inputs));
    },
    bindChild: (nextChild, inputs) =>
      createCompositeBoundChild(runtime.state.composite, owner, captureCompositeInputScope(nextChild, inputs)),
  };

  /** 当前作者回调的探测序号，所有派生作用域共用 */
  const probeSequence: CompositeProbeSequence = { index: 0 };
  /** 装配继承指定默认值与主题的作者能力视图 */
  const createLayoutContext = (
    inheritance = frame.context.inheritance,
    scopes: ReadonlyArray<Pick<IRScopeProps, 'theme' | 'defaults'>> = [],
  ): CompositeCompileContext => {
    const withScope: CompositeCompileContext['withScope'] = ({ theme, defaults }) => {
      if (theme === undefined && defaults === undefined) return view;
      const override = { theme, defaults };
      return createLayoutContext(
        resolveScopeInheritance(override, runtime.context.registries.themeRegistry, inheritance, compositeIrPath),
        [...scopes, override],
      );
    };
    const view: CompositeCompileContext = {
      ...runtimeInputContext,
      readContext: <TValue>(key: CompositeContextKey<TValue>) => {
        assertCompositeContextKey(key);
        return readBinding(frame.context.subtreeContext, key) as TValue | undefined;
      },
      provideContext: (nextChild, key, value) => {
        assertCompositeContextKey(key);
        const entry = runtime.state.composite.outputChildren.get(nextChild);
        if (entry && (entry.owner !== owner || entry.used || entry.placement?.used || entry.child.kind !== 'bound'))
          throw createContractViolationError('provideContext requires an unconsumed input child from this callback.');
        const inputs: ProvidedInputs =
          entry?.child.kind === 'bound'
            ? entry.child.runtimeInputs
            : { source: readCompositeChild(owner.label, nextChild, 'context child'), bindings: [] };
        const provided = new Map(inputs.provided);
        provided.set(key, value);
        return createCompositeBoundChild(
          runtime.state.composite,
          owner,
          {
            ...inputs,
            provided,
            transparentScope:
              inputs.transparentScope ??
              (!entry && 'type' in nextChild && nextChild.type === 'scope' && !('namespace' in nextChild)
                ? true
                : undefined),
          },
          entry?.placement ?? entry,
        );
      },
      canPatch,
      keyed: (key, output) => {
        const handle = Object.freeze({}) as CompositeCompileChild;
        (owner.keys ??= new WeakMap()).set(handle, { key, child: output });
        return handle;
      },
      theme: inheritance.theme,
      withScope,
      withTheme: theme => withScope({ theme }),
      /** 复用入口已校验并冻结的提案，派生作用域不改变布局约束 */
      proposal: frame.context.layout?.childProposal ?? naturalLayoutProposal,
      evaluation: { ...evaluation },
      ...createCompositeMeasurementMethods(probeContext, frame, probeSequence, inheritance, scopes),
      resolvePathTargets: (result, query) => {
        const entry = runtime.state.composite.layoutResults.get(result);
        if (entry === undefined || entry.owner !== owner)
          throw createContractViolationError(
            `${owner.label} target query requires a layout result from this callback.`,
          );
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
    };
    return view;
  };
  return createLayoutContext;
};
