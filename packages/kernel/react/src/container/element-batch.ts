import type { CompositeInputBinding, IRChild, IRScene } from '@retikz/core';
import { isPropertyPathEqual, jsonStructuralEquals } from '@retikz/foundation';
import type { WeaveBatch, WeaveElementPatch } from '@retikz/reconciler';
import type { SceneRuntime } from '@retikz/vanilla';

type Insertable = Extract<WeaveElementPatch, { kind: 'insert' }>['elements'][number];

const canInsert = (child: IRChild): child is Insertable =>
  !('namespace' in child) && (child.type !== 'scope' || child.children.every(canInsert));

/** 用显式同级身份匹配声明；匿名声明按同级位置解释 */
const identity = (child: IRChild, index: number): string =>
  JSON.stringify([
    'namespace' in child ? child.namespace : null,
    child.type,
    child.key !== undefined ? ['key', child.key] : child.id !== undefined ? ['id', child.id] : index,
  ]);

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
    // 保留顺序未改变的同级声明；其余先删再插，避免重排时短暂出现重复 id
    const oldIndexes = new Map(previous.map((child, i) => [identity(child, i), i]));
    if (oldIndexes.size !== previous.length) return false;
    const matched = new Map<number, number>();
    let last = -1;
    const keys = new Set<string>();
    for (const [i, child] of next.entries()) {
      const key = identity(child, i);
      if (keys.has(key)) return false;
      keys.add(key);
      const index = oldIndexes.get(key);
      if (index !== undefined && index > last) {
        matched.set(i, index);
        last = index;
      }
    }
    const previousInputs = groupBindings(oldInputs);
    const nextInputs = groupBindings(newInputs);
    const retained = new Set(matched.values());
    const parentId = runtime.getScopeId(oldPath, expected);
    for (let i = previous.length - 1; i >= 0; i--) {
      if (retained.has(i)) continue;
      if ('namespace' in previous[i]) return false;
      patched.push({ kind: 'remove', target: { kind: 'child', scopeId: parentId, index: i } });
    }
    for (const [i, child] of next.entries()) {
      const oldIndex = matched.get(i);
      if (oldIndex === undefined) {
        if (!canInsert(child)) return false;
        patched.push({ kind: 'insert', parentId, index: i, elements: [child] });
        continue;
      }
      const prior = previous[oldIndex];
      const target = { kind: 'child', scopeId: parentId, index: i } as const;
      if ('namespace' in child) {
        const bindings = nextInputs.get(i) ?? [];
        const old = previousInputs.get(oldIndex) ?? [];
        if (
          !jsonStructuralEquals(prior, child) ||
          bindings.length !== old.length ||
          bindings.some((value, j) => value.input !== old[j].input || !isPropertyPathEqual(value.path, old[j].path))
        ) {
          patched.push({ kind: 'update', target, input: child, bindings });
        }
      } else if (child.type === 'scope' && !('namespace' in prior) && prior.type === 'scope') {
        const { children: priorChildren, ...priorOwn } = prior;
        const { children, ...own } = child;
        if (!jsonStructuralEquals(priorOwn, own)) patched.push({ kind: 'update', target, input: own });
        if (
          (children !== priorChildren || previousInputs.has(oldIndex) || nextInputs.has(i)) &&
          !visit(
            priorChildren,
            children,
            [...oldPath, oldIndex],
            previousInputs.get(oldIndex) ?? [],
            nextInputs.get(i) ?? [],
          )
        )
          return false;
      } else if (!jsonStructuralEquals(prior, child)) patched.push({ kind: 'update', target, input: child });
    }
    return true;
  };
  return visit(oldChildren, newChildren, [], oldBindings, newBindings) ? { patched } : undefined;
};
