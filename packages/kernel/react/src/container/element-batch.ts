import type { CompositeInputBinding, IRChild, IRScene } from '@retikz/core';
import { isPropertyPathEqual, jsonStructuralEquals } from '@retikz/foundation';
import type { WeaveBatch, WeaveElementPatch } from '@retikz/reconciler';
import type { SceneRuntime } from '@retikz/vanilla';

type Insertable = Extract<WeaveElementPatch, { kind: 'insert' }>['elements'][number];

const canInsert = (child: IRChild): child is Insertable =>
  !('namespace' in child) && (child.type !== 'scope' || child.children.every(canInsert));

/** ⚡基础元素的类型是固定枚举；只有 Composite 的两个开放名称需要结构化编码。 */
const identity = (child: IRChild, index: number): string => {
  const type = 'namespace' in child ? JSON.stringify([child.namespace, child.type]) : child.type;
  if (child.key !== undefined) return type + ':key:' + child.key;
  if (child.id !== undefined) return type + ':id:' + child.id;
  return type + ':index:' + index;
};

/** ⚡仅对乱序兄弟求旧下标的最长递增子序列；未保留的位置改为插入。 */
const retainOrderedChildren = (matches: Int32Array, next: ReadonlyArray<IRChild>): boolean => {
  const tails: Array<number> = [];
  const successors = new Int32Array(matches.length);
  // 从右向左找递减序列；同长时优先保留在新声明中先出现的项，保持原有更新身份。
  let anchor = Infinity;
  for (let i = matches.length - 1; i >= 0; i--) {
    const rank = matches[i];
    if (rank < 0) continue;
    // 若前面的匹配跨过了不可重插的子树，沿用原来的整图替换边界。
    if (rank > anchor) return false;
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (matches[tails[middle]] > rank) low = middle + 1;
      else high = middle;
    }
    successors[i] = low === 0 ? -1 : tails[low - 1];
    tails[low] = i;
    // 必须保留 Composite 或包含它的 Scope；截断无法经过该锚点的更长候选。
    if (!canInsert(next[i])) {
      anchor = rank;
      tails.length = low + 1;
    }
  }
  let keep = tails[tails.length - 1];
  for (let i = 0; i < matches.length; i++) {
    if (i === keep) keep = successors[i];
    else matches[i] = -1;
  }
  return true;
};

/** 返回同序标记或每个新位置对应的旧下标（-1 表示插入）；身份不唯一时不能推导批次。 */
const matchChildren = (previous: ReadonlyArray<IRChild>, next: ReadonlyArray<IRChild>) => {
  const indexes = new Map<string, number>();
  let aligned = previous.length === next.length;
  for (let i = 0; i < previous.length; i++) {
    const key = identity(previous[i], i);
    indexes.set(key, i);
    if (aligned && previous[i] !== next[i] && key !== identity(next[i], i)) aligned = false;
  }
  if (indexes.size !== previous.length) return undefined;
  // ⚡同序时一次唯一性检查同时覆盖新旧声明，不构造匹配表和保留集合。
  if (aligned) return 'aligned';

  const matches = new Int32Array(next.length);
  let highest = -1;
  let reordered = false;
  for (let i = 0; i < next.length; i++) {
    const key = identity(next[i], i);
    const index = indexes.get(key);
    if (index === -1) return undefined;
    indexes.set(key, -1);
    matches[i] = index ?? -1;
    if (index === undefined) continue;
    if (index < highest) reordered = true;
    else highest = index;
  }
  if (reordered && !retainOrderedChildren(matches, next)) return undefined;
  return matches;
};

const childTarget = (scopeId: string, index: number) => ({ kind: 'child' as const, scopeId, index });

/** 将同一次声明更新转为有序批次；根配置或不可插入的子树须由完整替换处理 */
export const buildElementBatch = (
  runtime: SceneRuntime,
  before: IRScene,
  after: IRScene,
  oldBindings: ReadonlyArray<CompositeInputBinding> = [],
  newBindings: ReadonlyArray<CompositeInputBinding> = [],
): WeaveBatch | undefined => {
  const { children: oldChildren, ...oldRoot } = before;
  const { children: newChildren, ...newRoot } = after;
  if (!jsonStructuralEquals(oldRoot, newRoot)) return undefined;
  const expected = runtime.current;
  const patched: Array<WeaveElementPatch> = [];

  const groupBindings = (bindings: ReadonlyArray<CompositeInputBinding>) => {
    // ⚡普通场景没有运行时绑定，不为每层 Scope 创建空 Map。
    if (!bindings.length) return undefined;
    const groups = new Map<number, Array<CompositeInputBinding>>();
    for (const binding of bindings) {
      const [field, index, ...path] = binding.path;
      if (field !== 'children' || typeof index !== 'number') continue;
      const group = groups.get(index);
      const relative = { path, input: binding.input };
      if (group) group.push(relative);
      else groups.set(index, [relative]);
    }
    return groups;
  };

  const visit = (
    previous: ReadonlyArray<IRChild>,
    next: ReadonlyArray<IRChild>,
    oldPath: Array<number>,
    oldInputs: ReadonlyArray<CompositeInputBinding>,
    newInputs: ReadonlyArray<CompositeInputBinding>,
  ): boolean => {
    const matches = matchChildren(previous, next);
    if (matches === undefined) return false;
    const previousInputs = groupBindings(oldInputs);
    const nextInputs = groupBindings(newInputs);
    const parentId = runtime.getScopeId(oldPath, expected);
    if (matches !== 'aligned') {
      // ⚡保留的下标已严格递增，反向扫描即可先删后插，不再建立 Set。
      let cursor = matches.length - 1;
      for (let i = previous.length - 1; i >= 0; i--) {
        while (cursor >= 0 && matches[cursor] === -1) cursor--;
        if (cursor >= 0 && matches[cursor] === i) {
          cursor--;
          continue;
        }
        if ('namespace' in previous[i]) return false;
        patched.push({ kind: 'remove', target: childTarget(parentId, i) });
      }
    }
    for (let i = 0; i < next.length; i++) {
      const child = next[i];
      const oldIndex = matches === 'aligned' ? i : matches[i];
      if (oldIndex === -1) {
        if (!canInsert(child)) return false;
        patched.push({ kind: 'insert', parentId, index: i, elements: [child] });
        continue;
      }
      const prior = previous[oldIndex];
      if ('namespace' in child) {
        const bindings = nextInputs?.get(i) ?? [];
        const old = previousInputs?.get(oldIndex) ?? [];
        if (
          !jsonStructuralEquals(prior, child) ||
          bindings.length !== old.length ||
          bindings.some((value, j) => value.input !== old[j].input || !isPropertyPathEqual(value.path, old[j].path))
        ) {
          patched.push({ kind: 'update', target: childTarget(parentId, i), input: child, bindings });
        }
      } else if (child.type === 'scope' && !('namespace' in prior) && prior.type === 'scope') {
        const { children: priorChildren, ...priorOwn } = prior;
        const { children, ...own } = child;
        if (!jsonStructuralEquals(priorOwn, own))
          patched.push({ kind: 'update', target: childTarget(parentId, i), input: own });
        if (
          (children !== priorChildren || previousInputs?.has(oldIndex) || nextInputs?.has(i)) &&
          !visit(
            priorChildren,
            children,
            [...oldPath, oldIndex],
            previousInputs?.get(oldIndex) ?? [],
            nextInputs?.get(i) ?? [],
          )
        )
          return false;
      } else if (!jsonStructuralEquals(prior, child))
        patched.push({ kind: 'update', target: childTarget(parentId, i), input: child });
    }
    return true;
  };
  return visit(oldChildren, newChildren, [], oldBindings, newBindings) ? { patched } : undefined;
};
