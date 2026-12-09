import type {
  CompileOccurrenceLocator,
  CompositeOutputChild,
  CompositeCompileScopeProps,
  CompositeOutputPatch,
  CompositeReplayWrapper,
  IRScope,
  IRScopeProps,
} from '@retikz/core';
import { createContractViolationError } from '@retikz/core';

import type {
  CompositeCompileOwner,
  CompositeCompileState,
  CompositeReplayDeclaration,
  ProvidedInputs,
} from '../../runtime';
import { readCompositeChild } from './handle';
import { applyOutputPatches, opaqueDescendantIds, packOutputList } from './output-list';
import type { CompositeOutputList, Declaration } from './output-list';

const eligiblePages = new WeakMap<Array<Declaration>, boolean>();

/** 只跨轮复用封闭的基本图元页；延迟 Path、嵌套作者及试算仍走原依赖通路 */
export const cacheablePage = (page: Array<Declaration>): boolean => {
  const prior = eligiblePages.get(page);
  if (prior !== undefined) return prior;
  const basic = (item: Declaration) =>
    item.value.kind === 'ir' && !('namespace' in item.value.child) && item.value.child.type !== 'scope';
  const eligible = page.every(item =>
    item.value.kind === 'scope' || item.value.kind === 'irScope'
      ? item.value.children.pages.length <= 1 && item.value.children.pages.every(group => group.every(basic))
      : basic(item) && item.value.kind === 'ir' && item.value.child.type !== 'path',
  );
  eligiblePages.set(page, eligible);
  return eligible;
};

/** 消费本轮作者声明，建立不持有回调句柄的基线 */
export const createCompositeDeclarations = (
  session: CompositeCompileState,
  owner: CompositeCompileOwner,
  checkOwner: (id: string) => void,
): {
  list: (children: ReadonlyArray<CompositeOutputChild>) => CompositeOutputList;
  patch: (previous: CompositeOutputList, patches: ReadonlyArray<CompositeOutputPatch>) => CompositeOutputList;
  freshReplays: WeakMap<Declaration, CompositeOutputChild>;
  validateNested: (item: Declaration, ids: ReadonlyMap<string, number>) => void;
  readonly canBorrowChildren: boolean;
  hasOutputIdentity: (children: ReadonlyArray<CompositeOutputChild>) => boolean;
} => {
  const used = new Set<object>();
  const guards = new WeakMap<Declaration, Set<string>>();
  let needsMaterialization = false;
  const freshReplays = new WeakMap<Declaration, CompositeOutputChild>();
  const fail = (reason: string): never => {
    throw createContractViolationError(owner.label + ': ' + reason);
  };
  const consume = (handle: object) => {
    if (used.has(handle)) fail('the same output child or replay token was used more than once');
    used.add(handle);
  };
  // 无增量基线的全量编译也须消费 key；其余输出仍可直接交给原遍历器
  const hasOutputIdentity = (children: ReadonlyArray<CompositeOutputChild>): boolean => {
    for (const [index, child] of children.entries()) {
      const entry = session.outputChildren.get(child);
      if (entry) {
        if (
          (entry.child.kind === 'bound' &&
            (entry.child.child.key !== undefined || entry.child.runtimeInputs.transparentScope)) ||
          (entry.child.kind === 'replay' &&
            session.replayTransactions.get(entry.child.replay)?.declaration?.child.key !== undefined)
        )
          return true;
        if (
          entry.child.kind === 'scope' &&
          (entry.child.props.key !== undefined || hasOutputIdentity(entry.child.children))
        )
          return true;
        continue;
      }
      const ir = readCompositeChild(owner.label, child, `output child at index ${index}`);
      if (ir.key !== undefined || (!('namespace' in ir) && ir.type === 'scope' && hasOutputIdentity(ir.children)))
        return true;
    }
    return false;
  };
  const capture = (child: CompositeOutputChild, key?: string): Declaration => {
    const keyed = owner.keys?.get(child);
    if (keyed) {
      if (key !== undefined && key !== keyed.key) return fail('replacement cannot change the slot key');
      return capture(keyed.child, keyed.key);
    }
    const entry = session.outputChildren.get(child);
    if (!entry) {
      let ir = readCompositeChild(owner.label, child, 'output child');
      if ('namespace' in ir && ir.key !== undefined) {
        key ??= ir.key;
        needsMaterialization = true;
      }
      if (!('namespace' in ir) && 'key' in ir) {
        const { key: inlineKey, ...element } = ir;
        if (inlineKey !== undefined && key !== undefined && inlineKey !== key)
          return fail('replacement cannot change the slot key');
        key = inlineKey ?? key;
        ir = element;
        needsMaterialization = true;
      }
      if (!('namespace' in ir) && ir.type === 'scope') {
        // 首次提交即建立子页，按下标替换时不用重新枚举原始 IR 兄弟
        needsMaterialization = true;
        const { type: _type, children, ...props } = ir;
        return { key, value: { kind: 'irScope', props, children: list(children) } };
      }
      return { key, value: { kind: 'ir', child: ir } };
    }
    if (entry.owner !== owner || entry.used) return fail('output child belongs to another callback or was consumed');
    consume(entry.placement ?? entry);
    const output = entry.child;
    if (output.kind === 'scope') {
      const { key: inlineKey, ...props } = output.props;
      if (inlineKey !== undefined) {
        key ??= inlineKey;
        needsMaterialization = true;
      }
      return { key, value: { kind: 'scope', props, children: list(output.children) } };
    }
    if (output.kind === 'bound') {
      if (output.runtimeInputs.transparentScope) {
        const declaration = capture(output.child, key);
        if (declaration.value.kind !== 'irScope') return fail('expected a raw scope declaration');
        declaration.value.provided = output.runtimeInputs.provided;
        return declaration;
      }
      if (output.child.key !== undefined) needsMaterialization = true;
      return {
        key: key ?? output.child.key,
        nestedIds: opaqueDescendantIds(output.child),
        value: { kind: 'bound', child: output.child, inputs: output.runtimeInputs },
      };
    }
    consume(output.replay);
    const transaction = session.replayTransactions.get(output.replay);
    if (transaction?.placement) consume(transaction.placement);
    const probe = transaction?.declaration;
    if (!probe) return fail('invalid replay declaration');
    if (probe.child.key !== undefined) needsMaterialization = true;
    const item: Declaration = {
      key: key ?? probe.child.key,
      nestedIds: transaction.nestedIds,
      value: { kind: 'replay', probe, wrapper: output.wrapper },
    };
    freshReplays.set(item, child);
    return item;
  };
  const list = (children: ReadonlyArray<CompositeOutputChild>): CompositeOutputList =>
    packOutputList(
      children.map(child => capture(child)),
      fail,
    );
  return {
    list,
    patch: (previous, patches) =>
      applyOutputPatches(previous, patches, capture, fail, checkOwner, (item, id) => {
        let requests = guards.get(item);
        if (!requests) guards.set(item, (requests = new Set()));
        requests.add(id);
      }),
    validateNested: (item, ids) => {
      for (const id of guards.get(item) ?? []) if (ids.has(id)) fail('output id belongs to a nested author: ' + id);
    },
    freshReplays,
    hasOutputIdentity,
    get canBorrowChildren() {
      return !owner.keys && !needsMaterialization;
    },
  };
};

/** 仅物化当前执行页；替换地址与本轮诊断位置分别传递 */
export const materializeCompositeDeclaration = (
  item: Declaration,
  occurrence: CompileOccurrenceLocator,
  ops: {
    identify?: (occurrence: CompileOccurrenceLocator, key: string | null) => void;
    scope: (props: CompositeCompileScopeProps, children: ReadonlyArray<CompositeOutputChild>) => CompositeOutputChild;
    pagedScope: (
      props: CompositeCompileScopeProps,
      children: CompositeOutputList,
      occurrence: CompileOccurrenceLocator,
    ) => CompositeOutputChild;
    irScope: (
      props: IRScopeProps,
      children: CompositeOutputList,
      occurrence: CompileOccurrenceLocator,
      provided?: ReadonlyMap<object, unknown>,
    ) => IRScope;
    bind: (inputs: ProvidedInputs) => CompositeOutputChild;
    replay: (probe: CompositeReplayDeclaration, wrapper?: CompositeReplayWrapper) => CompositeOutputChild;
    freshReplays: WeakMap<Declaration, CompositeOutputChild>;
  },
  duplicates?: ReadonlySet<string>,
): CompositeOutputChild => {
  const index = occurrence.expansionPath.at(-1)?.index;
  if (duplicates?.has(item.key ?? String(index))) ops.identify?.(occurrence, null);
  else if (item.key !== undefined) ops.identify?.(occurrence, item.key);
  const value = item.value;
  if (value.kind === 'ir') return value.child;
  if (value.kind === 'irScope') return ops.irScope(value.props, value.children, occurrence, value.provided);
  if (value.kind === 'bound') return ops.bind(value.inputs);
  if (value.kind === 'replay') return ops.freshReplays.get(item) ?? ops.replay(value.probe, value.wrapper);
  if (value.children.pages.length > 1) return ops.pagedScope(value.props, value.children, occurrence);
  const children: Array<CompositeOutputChild> = [];
  for (const page of value.children.pages)
    for (const child of page) {
      const position = {
        sourcePath: occurrence.sourcePath,
        expansionPath: [...occurrence.expansionPath, { kind: 'scopeChild' as const, index: children.length }],
      };
      children.push(materializeCompositeDeclaration(child, position, ops, value.children.duplicates));
    }
  return ops.scope(value.props, children);
};
