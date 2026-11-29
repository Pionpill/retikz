import type {
  CompositeCompileScopeProps,
  CompositeInputScope,
  CompositeOutputPatch,
  CompositeOutputChild,
  CompositeReplayWrapper,
  IRChild,
  IRScopeProps,
} from '@retikz/core';

import type { CompositeReplayTransaction } from '../../runtime';

type Probe = NonNullable<CompositeReplayTransaction['declaration']>;
// 作者声明快照；运行时句柄在捕获时已转换为可重新物化的值
export type Declaration = {
  key?: string;
  nestedIds?: ReadonlyMap<string, number>;
  value:
    | { kind: 'ir'; child: IRChild }
    | { kind: 'bound'; child: IRChild; inputs: CompositeInputScope }
    | { kind: 'scope'; props: CompositeCompileScopeProps; children: CompositeOutputList }
    | { kind: 'irScope'; props: IRScopeProps; children: CompositeOutputList }
    | { kind: 'replay'; probe: Probe; wrapper?: CompositeReplayWrapper };
};

/** 固定大小的输出页；替换不复制同父 key 索引 */
export const compositePageSize = 32;
// 每个容器维护自己的兄弟 key 与子树 Scope 索引
export type CompositeOutputList = {
  pages: Array<Array<Declaration>>;
  duplicates?: ReadonlySet<string>;
  hasDuplicateKeys: boolean;
  authors?: ReadonlySet<number>;
  length: number;
  keys: ReadonlyMap<string, number>;
  // 当前作者子树内的显式 Scope key → 通往该 Scope 的直接子项
  scopeKeys: ReadonlyMap<string, number>;
  // 子树中的绘图 id → 通往最后声明的直接子项，不穿透嵌套组件
  ids: ReadonlyMap<string, number>;
};

type Fail = (reason: string) => never;
type Scope = Extract<Declaration['value'], { children: CompositeOutputList }>;
const scopeOf = ({ value }: Declaration): Scope | undefined =>
  value.kind === 'scope' || value.kind === 'irScope' ? value : undefined;
const itemAt = ({ pages }: CompositeOutputList, index: number) =>
  pages[Math.floor(index / compositePageSize)][index % compositePageSize];
const emptyIndex: ReadonlyMap<string, number> = new Map();
const idOf = ({ value }: Declaration) => {
  if (value.kind === 'scope' || value.kind === 'irScope') return value.props.id;
  return value.kind === 'replay' ? value.probe.child.id : value.child.id;
};
const containsAuthor = (item: Declaration) => {
  const value = item.value;
  if (value.kind === 'scope' || value.kind === 'irScope') return !!value.children.authors?.size;
  if (value.kind === 'replay' || value.kind === 'bound') return true;
  return 'namespace' in value.child;
};
// 绑定和重放的原始 Scope 保持不透明，其内部声明仍参与场景 id 遮蔽
export const opaqueDescendantIds = (child: IRChild): Map<string, number> | undefined => {
  let ids: Map<string, number> | undefined;
  const visit = (item: IRChild) => {
    if ('namespace' in item || item.type !== 'scope') return;
    for (const [index, nested] of item.children.entries()) {
      if (nested.id !== undefined) (ids ??= new Map()).set(nested.id, index);
      visit(nested);
    }
  };
  visit(child);
  return ids;
};
const indexIds = (pages: ReadonlyArray<ReadonlyArray<Declaration>>) => {
  let ids: Map<string, number> | undefined;
  let index = 0;
  for (const page of pages)
    for (const item of page) {
      const id = idOf(item);
      if (id !== undefined) (ids ??= new Map()).set(id, index);
      const nestedIds = scopeOf(item)?.children.ids ?? item.nestedIds;
      if (nestedIds?.size) {
        ids ??= new Map();
        for (const nested of nestedIds.keys()) ids.set(nested, index);
      }
      index++;
    }
  return ids ?? emptyIndex;
};

// Scope 的结构身份仅在当前作者的输出树内传播，不穿透绑定、重放或嵌套作者
const indexScopeKeys = (pages: CompositeOutputList['pages'], fail: Fail): ReadonlyMap<string, number> => {
  let keys: Map<string, number> | undefined;
  const add = (key: string, index: number) => {
    if (keys?.has(key)) fail('duplicate output scope key: ' + key);
    (keys ??= new Map()).set(key, index);
  };
  for (const [pageIndex, page] of pages.entries()) {
    for (const [offset, item] of page.entries()) {
      const scope = scopeOf(item);
      if (!scope) continue;
      const index = pageIndex * compositePageSize + offset;
      if (item.key !== undefined) add(item.key, index);
      for (const key of scope.children.scopeKeys.keys()) add(key, index);
    }
  }
  return keys ?? emptyIndex;
};

// 结构改动只重排当前容器；相同位置、相同声明的完整页继续复用
export const packOutputList = (
  items: ReadonlyArray<Declaration>,
  fail: Fail,
  previous?: CompositeOutputList,
): CompositeOutputList => {
  const pages: Array<Array<Declaration>> = [];
  const keys = new Map<string, number>();
  let duplicates: Set<string> | undefined;
  let authors: Set<number> | undefined;
  for (let start = 0; start < items.length; start += compositePageSize) {
    const end = Math.min(start + compositePageSize, items.length);
    const old = previous?.pages[pages.length];
    let unchanged = old?.length === end - start;
    for (let i = start; i < end; i++) {
      const item = items[i];
      if (containsAuthor(item)) (authors ??= new Set()).add(i);
      const key = item.key ?? String(i);
      if (keys.has(key) && !duplicates?.has(key)) {
        (duplicates ??= new Set()).add(key);
      }
      keys.set(key, i);
      unchanged &&= old?.[i - start] === item;
    }
    pages.push(unchanged && old ? old : items.slice(start, end));
  }
  return {
    pages,
    keys,
    duplicates,
    authors,
    hasDuplicateKeys: !!duplicates || items.some(item => scopeOf(item)?.children.hasDuplicateKeys),
    length: items.length,
    ids: indexIds(pages),
    scopeKeys: indexScopeKeys(pages, fail),
  };
};

// 诊断描述最终候选树；没有冲突的树直接跳过，包括空补丁更新
export const reportOutputKeyWarnings = (list: CompositeOutputList, warn: (message: string) => void) => {
  if (!list.hasDuplicateKeys) return;
  for (const key of list.duplicates ?? []) warn('duplicate sibling key: ' + key);
  for (const page of list.pages)
    for (const item of page) {
      const scope = scopeOf(item);
      if (scope?.children.hasDuplicateKeys) reportOutputKeyWarnings(scope.children, warn);
    }
};

// 将嵌套作者的发布归到外层第一个不透明声明，不开放其私有子项
export const nestedOwnerAt = (
  list: CompositeOutputList,
  path: ReadonlyArray<{ index: number }>,
  depth: number,
): Declaration => {
  const item = itemAt(list, path[depth].index);
  const scope = scopeOf(item);
  return scope && depth + 1 < path.length ? nestedOwnerAt(scope.children, path, depth + 1) : item;
};

// 所有嵌套结果就绪后统一更新索引，每个受影响的页最多复制一次
export const attachNestedIds = (
  list: CompositeOutputList,
  publications: ReadonlyMap<Declaration, ReadonlyMap<string, number>>,
): CompositeOutputList => {
  if (!list.authors || !publications.size) return list;
  let pages = list.pages;
  for (const index of list.authors) {
    const pageIndex = Math.floor(index / compositePageSize);
    const offset = index % compositePageSize;
    const item = list.pages[pageIndex][offset];
    const scope = scopeOf(item);
    let next: Declaration;
    if (scope) {
      const children = attachNestedIds(scope.children, publications);
      if (children === scope.children) continue;
      next = { ...item, value: { ...scope, children } };
    } else {
      const ids = publications.get(item);
      if (!ids || ids === item.nestedIds || (!ids.size && !item.nestedIds?.size)) continue;
      next = { ...item, nestedIds: ids };
    }
    if (pages === list.pages) pages = pages.slice();
    if (pages[pageIndex] === list.pages[pageIndex]) pages[pageIndex] = pages[pageIndex].slice();
    pages[pageIndex][offset] = next;
  }
  return pages === list.pages ? list : { ...list, pages, ids: indexIds(pages) };
};

type Slot = { list: CompositeOutputList; path: Array<number>; index: number };
type Selection = Extract<CompositeOutputPatch, { kind: 'move' }>['from'];
type Placement = Extract<CompositeOutputPatch, { kind: 'move' }>['to'];

// 只复制写过的目录和页，失败时丢弃本批候选；不修改已提交基线
export const applyOutputPatches = (
  previous: CompositeOutputList,
  patches: ReadonlyArray<CompositeOutputPatch>,
  capture: (child: CompositeOutputChild) => Declaration,
  fail: Fail,
  checkOwner: (id: string) => void,
  guardNested: (item: Declaration, id: string) => void,
): CompositeOutputList => {
  let root = previous;
  const owned = new WeakSet<object>();
  const writable = <T>(array: Array<T>): Array<T> => {
    if (owned.has(array)) return array;
    const copy = array.slice();
    owned.add(copy);
    return copy;
  };
  const write = (list: CompositeOutputList, index: number, next: Declaration): CompositeOutputList => {
    const before = itemAt(list, index);
    const oldScope = scopeOf(before);
    const newScope = scopeOf(next);
    const scopeKeysChanged =
      (oldScope && before.key) !== (newScope && next.key) ||
      (oldScope?.children.scopeKeys ?? emptyIndex) !== (newScope?.children.scopeKeys ?? emptyIndex);
    const idsChanged =
      idOf(before) !== idOf(next) ||
      (oldScope?.children.ids ?? before.nestedIds ?? emptyIndex) !==
        (newScope?.children.ids ?? next.nestedIds ?? emptyIndex);
    const pages = writable(list.pages);
    const page = Math.floor(index / compositePageSize);
    pages[page] = writable(pages[page]);
    pages[page][index % compositePageSize] = next;
    const hasDuplicateKeys =
      oldScope?.children.hasDuplicateKeys === newScope?.children.hasDuplicateKeys
        ? list.hasDuplicateKeys
        : !!list.duplicates || pages.some(group => group.some(item => scopeOf(item)?.children.hasDuplicateKeys));
    let authors = list.authors;
    if (containsAuthor(before) !== containsAuthor(next)) {
      const updated = new Set(authors);
      if (containsAuthor(next)) updated.add(index);
      else updated.delete(index);
      authors = updated.size ? updated : undefined;
    }
    return {
      ...list,
      pages,
      authors,
      hasDuplicateKeys,
      scopeKeys: scopeKeysChanged ? indexScopeKeys(pages, fail) : list.scopeKeys,
      ids: idsChanged ? indexIds(pages) : list.ids,
    };
  };
  const edit = (path: Array<number>, transform: (list: CompositeOutputList) => CompositeOutputList) => {
    const descend = (list: CompositeOutputList, depth: number): CompositeOutputList => {
      if (depth === path.length) return transform(list);
      const index = path[depth];
      const item = itemAt(list, index);
      const scope = scopeOf(item)!;
      return write(list, index, { key: item.key, value: { ...scope, children: descend(scope.children, depth + 1) } });
    };
    root = descend(root, 0);
  };
  // 嵌套作者可能在本批才插入或第一次发布该 id，等其输出就绪再核对所有权
  const guardLaterAuthors = (list: CompositeOutputList, start: number, id: string) => {
    if (!list.authors) return;
    for (const index of list.authors) {
      if (index < start) continue;
      const item = itemAt(list, index);
      const scope = scopeOf(item);
      if (scope) guardLaterAuthors(scope.children, 0, id);
      else if (containsAuthor(item)) guardNested(item, id);
    }
  };
  // 索引允许穿过匿名 Scope，无需扫描同父兄弟或把内部路径交给作者
  const findId = (id: string): Slot => {
    checkOwner(id);
    let list = root;
    const path: Array<number> = [];
    let index = list.ids.get(id);
    while (index !== undefined) {
      guardLaterAuthors(list, index + 1, id);
      const item = itemAt(list, index);
      if (item.nestedIds?.has(id)) return fail('output id belongs to a nested author: ' + id);
      const scope = scopeOf(item);
      if (!scope?.children.ids.has(id)) {
        if (scope) guardLaterAuthors(scope.children, 0, id);
        else if (containsAuthor(item)) guardNested(item, id);
        return { list, path, index };
      }
      path.push(index);
      list = scope.children;
      index = list.ids.get(id);
    }
    return fail('unknown or unowned output id: ' + id);
  };
  const findScope = (key: string): Slot => {
    let list = root;
    const path: Array<number> = [];
    for (;;) {
      const index = list.scopeKeys.get(key) ?? fail('unknown output scope key: ' + key);
      const item = itemAt(list, index);
      if (item.key === key) return { list, path, index };
      path.push(index);
      list = scopeOf(item)!.children;
    }
  };
  const container = (parent?: string) => {
    if (parent === undefined) return { list: root, path: [] };
    const slot = findScope(parent);
    return { list: scopeOf(itemAt(slot.list, slot.index))!.children, path: [...slot.path, slot.index] };
  };
  const keyedIndex = (list: CompositeOutputList, key: string) =>
    list.keys.get(key) ?? fail('unknown output key: ' + key);
  const select = ({ id, parent, target }: Selection): Slot => {
    if (id !== undefined) return findId(id);
    if (target === undefined) return findScope(parent);
    const slot = container(parent);
    return { ...slot, index: keyedIndex(slot.list, target) };
  };
  const placement = ({ id, parent, target, position }: Placement): Slot => {
    if (id !== undefined) {
      const anchor = findId(id);
      return { ...anchor, index: anchor.index + Number(position === 'after') };
    }
    const slot = container(parent);
    const index =
      target === undefined ? slot.list.length : keyedIndex(slot.list, target) + Number(position === 'after');
    return { ...slot, index };
  };
  const insert = (slot: Slot, items: Array<Declaration>) =>
    edit(slot.path, list => {
      const old = list.pages.flat();
      return packOutputList(old.slice(0, slot.index).concat(items, old.slice(slot.index)), fail, list);
    });
  const remove = (slot: Slot) =>
    edit(slot.path, list => {
      const items = list.pages.flat();
      items.splice(slot.index, 1);
      return packOutputList(items, fail, list);
    });
  for (const patch of patches) {
    if (patch.kind === 'insert') {
      const slot = placement(patch);
      if (patch.content.length)
        insert(
          slot,
          patch.content.map(child => capture(child)),
        );
    } else if (patch.kind === 'delete') {
      const { id, parent, target } = patch;
      if (id === undefined && target === undefined) {
        remove(select({ parent }));
        continue;
      }
      // 先在本条操作开始时的候选树中定位全部元素，再按容器去重、从深到浅删除
      const groups = new Map<CompositeOutputList, { path: Array<number>; indices: Set<number> }>();
      const mark = (slot: Slot) => {
        let group = groups.get(slot.list);
        if (!group) groups.set(slot.list, (group = { path: slot.path, indices: new Set() }));
        group.indices.add(slot.index);
      };
      if (id !== undefined) {
        for (const name of typeof id === 'string' ? [id] : id) mark(findId(name));
      } else if (target !== undefined) {
        const slot = container(parent);
        for (const key of typeof target === 'string' ? [target] : target)
          mark({ ...slot, index: keyedIndex(slot.list, key) });
      }
      for (const group of [...groups.values()].sort((a, b) => b.path.length - a.path.length)) {
        edit(group.path, list =>
          packOutputList(
            list.pages.flat().filter((_, index) => !group.indices.has(index)),
            fail,
            list,
          ),
        );
      }
    } else if (patch.kind === 'replace') {
      const slot = select(patch);
      const old = itemAt(slot.list, slot.index);
      const next = capture(patch.content);
      if (next.key !== undefined && next.key !== (old.key ?? String(slot.index)))
        fail('replacement cannot change the slot key');
      next.key = old.key;
      edit(slot.path, list => write(list, slot.index, next));
    } else {
      const from = select(patch.from);
      const to = placement(patch.to);
      const item = itemAt(from.list, from.index);
      if (from.list === to.list) {
        const index = to.index > from.index ? to.index - 1 : to.index;
        if (from.index === index) continue;
        edit(from.path, list => {
          const items = list.pages.flat();
          items.splice(from.index, 1);
          items.splice(index, 0, item);
          return packOutputList(items, fail, list);
        });
      } else {
        const source = [...from.path, from.index];
        if (source.every((n, depth) => n === to.path[depth])) fail('cannot move a scope into its own subtree');
        remove(from);
        // 移除可能改变目标祖先的下标；在候选树上重新定位插入点
        insert(placement(patch.to), [item]);
      }
    }
  }
  return root;
};
