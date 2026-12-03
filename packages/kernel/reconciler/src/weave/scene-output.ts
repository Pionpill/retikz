import type { Scene, ScenePrimitive } from '@retikz/core';
import { jsonStructuralEquals } from '@retikz/foundation';

import type { CompileOwnerKey, CompileProvenanceOwner, CompileProvenanceTracker, SceneIdentity } from '../compile';
import {
  createExecutionInvariantError,
  createSceneIdentity,
  emittedPrimitiveOrigin,
  generatedSceneSlot,
  readOutputEmission,
  SCENE_ROOT_IDENTITY,
} from '../compile';
import type { SceneBinding, SceneCommit, SceneOutputPatch } from '../scene';
import type { WeaveEntry, WeaveRoot } from './shared';
import { readWeaveCandidate, WeaveLookup } from './state';

/** 只在事务成功后发布与消息对应的下一版匹配基线 */
export type PreparedWeaveSceneOutput = Readonly<{ message: SceneCommit; publish: () => void }>;

/** 当前绘制位置；只在本批输出已完成排序后使用 */
type OutputRow = {
  binding: SceneBinding;
  primitive: ScenePrimitive;
  parent: SceneIdentity;
  before?: SceneIdentity;
  index: number;
  depth: number;
  author: WeaveEntry;
  slot: string;
  children?: Array<OutputRow>;
};

/** group 的变换、裁剪等自身变化不消费子项内容 */
const ownPrimitive = (primitive: ScenePrimitive) => {
  if (primitive.type !== 'group') return primitive;
  const { children, ...own } = primitive;
  void children;
  return own;
};

/** 只保留下一次身份匹配、属性比较和移动判断需要的旧事实 */
type PublishedRow = Pick<OutputRow, 'binding'> & {
  own: ReturnType<typeof ownPrimitive>;
};

/** 根级绘图事实独立于图元的插入、删除和属性更新 */
const appendRootPatches = (before: Scene, after: Scene, patches: Array<SceneOutputPatch>) => {
  if (!jsonStructuralEquals(before.layout, after.layout)) patches.push({ kind: 'setLayout', layout: after.layout });
  if (!jsonStructuralEquals(before.resources, after.resources))
    patches.push({ kind: 'setResources', resources: after.resources });
  if (!jsonStructuralEquals(before.animations, after.animations))
    patches.push({ kind: 'setAnimations', animations: after.animations });
};

/** 从旧顺序中保留最长的目标有序子序列；已保序的区间无需搜索 */
const retainOrderedRows = (ranks: Array<number>, rows: Array<OutputRow>, retained: Set<SceneIdentity>) => {
  if (ranks.every((rank, index) => !index || ranks[index - 1] < rank)) {
    for (const rank of ranks) retained.add(rows[rank].binding.identity);
    return;
  }
  // tails[length - 1] 指向该长度下末尾目标序号最小的子序列
  const tails: Array<number> = [];
  const previous: Array<number> = [];
  for (const [index, rank] of ranks.entries()) {
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (ranks[tails[middle]] < rank) low = middle + 1;
      else high = middle;
    }
    previous[index] = low ? tails[low - 1] : -1;
    tails[low] = index;
  }
  for (let index = tails[tails.length - 1]; index >= 0; index = previous[index]) {
    retained.add(rows[ranks[index]].binding.identity);
  }
};

/** 按 Weave 作者条目隔离历史基线，只有受影响的输出参与属性比较 */
export class WeaveSceneOutput {
  private readonly committed = new Map<WeaveEntry, Map<string, PublishedRow>>();

  private readonly ownerIdentities = new WeakMap<WeaveEntry, SceneIdentity>();

  private nextIdentity = 0;

  private order = new WeaveLookup<
    SceneIdentity,
    { parent: SceneIdentity; previous?: SceneIdentity; next?: SceneIdentity }
  >();

  private tails = new WeaveLookup<SceneIdentity, SceneIdentity>();

  private readonly generated = new WeakMap<object, number>();

  private readonly captured = new WeakMap<ScenePrimitive, Pick<OutputRow, 'author' | 'slot' | 'binding'>>();

  /** 仅借用仍属于本次会话成功基线的图元 */
  private retains(primitive: ScenePrimitive): boolean {
    const saved = this.captured.get(primitive);
    return saved !== undefined && this.committed.get(saved.author)?.get(saved.slot)?.binding === saved.binding;
  }

  /** 对已保留的顶层单图元贡献就地确定变化，不遍历整图寻找发生变化的节点 */
  prepareRetained(changed: ReadonlySet<WeaveEntry>, before: Scene, after: Scene, revision: number) {
    const patches: Array<SceneOutputPatch> = [];
    const writes: Array<() => void> = [];
    for (const author of changed) {
      if (author.type === 'coordinate') continue;
      if (author.type === 'scope') {
        const prior = author.current;
        const next = readWeaveCandidate(author);
        const rows = this.committed.get(author);
        if (
          !prior ||
          !next.compile ||
          !prior.compile ||
          prior.children !== next.children ||
          prior.compile.value.zIndex !== next.compile.value.zIndex ||
          rows?.size !== 1
        )
          return;
        const [slot, row] = rows.entries().next().value!;
        const own = next.compile.value.emit.overall;
        if (row.own.type !== 'group') return;
        if (!this.tails.has(row.binding.identity) && !own.id && !own.clipRef && !own.transforms?.length) return;
        if (!jsonStructuralEquals(row.own, own)) {
          patches.push({ kind: 'update', ...row.binding, primitive: own });
          writes.push(() => rows.set(slot, { ...row, own }));
        }
        continue;
      }
      if (author.type === 'composite') return;
      const state = readWeaveCandidate(author);
      const prior = author.current?.contribution;
      const next = state.contribution;
      const rows = this.committed.get(author);
      if (
        state.parent !== author.current?.parent ||
        !prior ||
        !next ||
        !rows ||
        rows.size !== 1 ||
        next.output.primitives.length !== 1 ||
        prior.zIndices[0] !== next.zIndices[0]
      )
        return;
      const [slot, row] = rows.entries().next().value!;
      const primitive = next.output.primitives[0];
      if (primitive.type === 'group' || row.own.type !== primitive.type) return;
      writes.push(() => this.captured.set(primitive, { author, slot, binding: row.binding }));
      if (!jsonStructuralEquals(row.own, primitive)) {
        patches.push({ kind: 'update', ...row.binding, primitive });
        writes.push(() => rows.set(slot, { ...row, own: primitive }));
      }
    }
    appendRootPatches(before, after, patches);
    const message: SceneCommit = { kind: 'patch', baseRevision: revision - 1, revision, patches };
    return {
      message,
      publish: () => {
        for (const write of writes) write();
      },
    };
  }

  /** 在编译已有的最终顺序遍历中接入候选收集；失败时直接丢弃候选 */
  begin(root: WeaveRoot, revision: number, changed: ReadonlySet<WeaveEntry>, previous?: Scene) {
    type Owner = { author: WeaveEntry | WeaveRoot; path: ReadonlyArray<string> };
    const tokenOf = (value: object) => {
      let token = this.generated.get(value);
      if (token === undefined) this.generated.set(value, (token = ++this.nextIdentity));
      return String(token);
    };
    const owners = new Map<CompileOwnerKey, Owner>();
    const resolveOwner = (
      key: CompileOwnerKey,
      records: ReadonlyMap<CompileOwnerKey, Omit<CompileProvenanceOwner, 'emissions'>>,
    ): Owner => {
      const cached = owners.get(key);
      if (cached) return cached;
      const record = records.get(key)!;
      if (!record.parent) return { author: root, path: [] };
      const parent = resolveOwner(record.parent, records);
      let result: Owner;
      if (!record.generated && (parent.author.type === 'root' || parent.author.type === 'scope')) {
        const author = readWeaveCandidate(parent.author).children[record.index];
        result = { author, path: [] };
      } else {
        const slot = generatedSceneSlot(key);
        const segments = typeof slot === 'string' ? ['key', slot] : ['instance', tokenOf(slot)];
        result = { author: parent.author, path: [...parent.path, record.kind, ...segments] };
      }
      owners.set(key, result);
      return result;
    };

    const rows: Array<OutputRow> = [];
    const changes = new Map<WeaveEntry, Map<string, OutputRow>>();
    const candidateBindings = new WeakSet<ScenePrimitive>();
    const locate = (primitive: ScenePrimitive, tracker: CompileProvenanceTracker) => {
      const cached = this.captured.get(primitive);
      if (cached && (candidateBindings.has(primitive) || this.retains(primitive))) return cached;
      const source = tracker[readOutputEmission](primitive);
      if (!source) throw createExecutionInvariantError('Missing emitted primitive for scene commit');
      const { emission, owners: records, repeated: repeatedRole } = source;
      const { author, path: ownerPath } = resolveOwner(emission.owner, records);
      if (author.type === 'root') throw createExecutionInvariantError('Document cannot emit a primitive');
      let owner = this.ownerIdentities.get(author);
      if (!owner) {
        owner = createSceneIdentity([root.scopeId, 'author', String(++this.nextIdentity)]);
        this.ownerIdentities.set(author, owner);
      }
      const slot = JSON.stringify(
        repeatedRole
          ? [...ownerPath, emission.role, tokenOf(emittedPrimitiveOrigin(primitive)), emission.ordinal]
          : [...ownerPath, emission.role],
      );
      const old = this.committed.get(author)?.get(slot);
      const binding = old?.binding ?? {
        identity: createSceneIdentity([...owner.path, 'emission', slot]),
        semanticOwner: ownerPath.length ? createSceneIdentity([...owner.path, 'output', ...ownerPath]) : owner,
      };
      const captured = { author, slot, binding };
      this.captured.set(primitive, captured);
      candidateBindings.add(primitive);
      return captured;
    };
    const bindContribution = (items: ReadonlyArray<ScenePrimitive>, tracker: CompileProvenanceTracker) => {
      for (const item of items) {
        if (candidateBindings.has(item) || this.retains(item)) continue;
        locate(item, tracker);
        if (item.type === 'group') bindContribution(item.children, tracker);
      }
    };
    const collect = (
      primitives: ReadonlyArray<ScenePrimitive>,
      tracker: CompileProvenanceTracker,
      region?: { parent: SceneIdentity; before?: SceneIdentity },
    ) => {
      const active = new Set<WeaveEntry>();
      if (previous)
        for (const source of changed) {
          let entry: WeaveEntry | WeaveRoot | undefined = source;
          while (entry && entry.type !== 'root' && !active.has(entry)) {
            active.add(entry);
            entry = (entry.pending ?? entry.current)?.parent;
          }
        }
      const visit = (
        items: ReadonlyArray<ScenePrimitive>,
        parent: SceneIdentity,
        depth: number,
        parentRow?: OutputRow,
        anchor?: SceneIdentity,
      ) => {
        let tail: OutputRow | undefined;
        for (const [index, primitive] of items.entries()) {
          const record = locate(primitive, tracker);
          if (tail) tail.before = record.binding.identity;
          // 干净子树只提供相邻锚点，不重建其身份表或递归检查已确认未变的后代
          const relocated = previous && this.order.get(record.binding.identity)?.parent !== parent;
          if (
            previous &&
            !relocated &&
            !active.has(record.author) &&
            this.committed.get(record.author)?.has(record.slot)
          ) {
            tail = undefined;
            continue;
          }
          const row: OutputRow = { ...record, primitive, parent, index, depth };
          rows.push(row);
          if (parentRow) (parentRow.children ??= []).push(row);
          if (!previous || relocated || changed.has(row.author) || !this.committed.get(row.author)?.has(row.slot)) {
            let group = changes.get(row.author);
            if (!group) changes.set(row.author, (group = new Map()));
            group.set(row.slot, row);
          }
          if (primitive.type === 'group') visit(primitive.children, row.binding.identity, depth + 1, row);
          tail = row;
        }
        if (tail) tail.before = anchor;
      };
      visit(primitives, region?.parent ?? SCENE_ROOT_IDENTITY, 0, undefined, region?.before);
    };

    /** 变更作者原先占据同一连续绘制区间时，沿用区间外的锚点，仅解释它自己的最终输出 */
    const collectRegion = (tracker: CompileProvenanceTracker) => {
      if (changed.size !== 1) return false;
      const author = changed.values().next().value!;
      if (author.type === 'scope' || author.type === 'coordinate') return false;
      const old = author.current?.contribution,
        next = readWeaveCandidate(author).contribution;
      const group = this.committed.get(author);
      if (!old || !next || !group?.size) return false;
      const z = old.zIndices[0] ?? 0;
      if (old.zIndices.some(v => (v ?? 0) !== z) || next.zIndices.some(v => (v ?? 0) !== z)) return false;
      const ids = new Set(Array.from(group.values(), row => row.binding.identity));
      let region: { parent: SceneIdentity; before?: SceneIdentity } | undefined;
      for (const id of ids) {
        const link = this.order.get(id)!;
        if (ids.has(link.parent) || (link.next && ids.has(link.next))) continue;
        if (region) return false;
        region = { parent: link.parent, before: link.next };
      }
      if (!region) return false;
      collect(next.output.primitives, tracker, region);
      return true;
    };
    const finish = (scene: Scene) => {
      let patches: Array<SceneOutputPatch> = [];
      const order = this.order.fork();
      const ends = this.tails.fork();
      const detach = (identity: SceneIdentity) => {
        const link = order.get(identity)!;
        if (link.previous) order.set(link.previous, { ...order.get(link.previous)!, next: link.next });
        if (link.next) order.set(link.next, { ...order.get(link.next)!, previous: link.previous });
        else if (link.previous) ends.set(link.parent, link.previous);
        else ends.delete(link.parent);
        order.delete(identity);
        return link.parent;
      };
      const insert = (identity: SceneIdentity, parent: SceneIdentity, next?: SceneIdentity) => {
        const prior = next ? order.get(next)?.previous : ends.get(parent);
        if (prior) order.set(prior, { ...order.get(prior)!, next: identity });
        if (next) order.set(next, { ...order.get(next)!, previous: identity });
        else ends.set(parent, identity);
        order.set(identity, { parent, previous: prior, next });
      };
      if (!previous) {
        for (const row of rows) insert(row.binding.identity, row.parent);
      } else {
        const place: Array<OutputRow> = [];
        const remove = new Map<SceneIdentity, PublishedRow>();
        for (const author of changed) {
          const group = changes.get(author);
          for (const [slot, old] of this.committed.get(author) ?? []) {
            if (!group?.has(slot)) remove.set(old.binding.identity, old);
          }
        }
        for (const [author, group] of changes) {
          for (const [slot, row] of group) {
            const old = this.committed.get(author)?.get(slot);
            place.push(row);
            const own = ownPrimitive(row.primitive);
            if (old && !jsonStructuralEquals(old.own, own)) {
              patches.push({ kind: 'update', ...row.binding, primitive: own });
            }
          }
        }
        const structural: Array<SceneOutputPatch> = [];
        const included = new Set<OutputRow>();
        const collectNewSubtree = (row: OutputRow, subtree: Array<OutputRow>): boolean => {
          if (this.committed.get(row.author)?.has(row.slot)) return false;
          subtree.push(row);
          return (
            row.primitive.type !== 'group' ||
            (row.primitive.children.length === (row.children?.length ?? 0) &&
              (!row.children || row.children.every(child => collectNewSubtree(child, subtree))))
          );
        };
        place.sort((a, b) => a.depth - b.depth || b.index - a.index);
        const retained = this.retainedPlacements(place, remove);
        for (const row of place) {
          if (included.has(row)) continue;
          const at = { parent: row.parent, before: row.before };
          if (this.committed.get(row.author)?.has(row.slot)) {
            const identity = row.binding.identity;
            if (retained.has(identity)) continue;
            const link = order.get(identity)!;
            if (link.parent === at.parent && link.next === at.before) continue;
            detach(identity);
            insert(identity, at.parent, at.before);
            structural.push({ kind: 'move', identity, ...at });
          } else {
            const subtree: Array<OutputRow> = [];
            const complete = collectNewSubtree(row, subtree);
            insert(row.binding.identity, at.parent, at.before);
            if (complete)
              for (const item of subtree) {
                included.add(item);
                if (item !== row) insert(item.binding.identity, item.parent);
              }
            const primitive =
              !complete && row.primitive.type === 'group' ? { ...row.primitive, children: [] } : row.primitive;
            structural.push({
              kind: 'insert',
              ...at,
              subtree: { primitive, identities: complete ? subtree.map(item => item.binding) : [row.binding] },
            });
          }
        }
        patches = structural.concat(patches);
        for (const row of remove.values()) {
          const parent = detach(row.binding.identity);
          if (!remove.has(parent)) patches.push({ kind: 'remove', identity: row.binding.identity });
        }
        appendRootPatches(previous, scene, patches);
      }
      const message: SceneCommit = previous
        ? { kind: 'patch', baseRevision: revision - 1, revision, patches }
        : { kind: 'snapshot', revision, scene, identities: rows.map(row => row.binding) };
      return {
        message,
        publish: () => {
          this.order = order;
          this.tails = ends;
          for (const author of changed) if (!changes.has(author)) this.committed.delete(author);
          for (const [author, group] of changes) {
            const saved = (!changed.has(author) && this.committed.get(author)) || new Map<string, PublishedRow>();
            for (const [slot, row] of group)
              saved.set(slot, {
                binding: row.binding,
                own: ownPrimitive(row.primitive),
              });
            this.committed.set(author, saved);
          }
        },
      };
    };
    return { bindContribution, collect, collectRegion, finish };
  }

  /** 只检查变化的同级区间，未变锚点隔开的图元不能相互替代 */
  private retainedPlacements(place: Array<OutputRow>, remove: ReadonlyMap<SceneIdentity, PublishedRow>) {
    const retained = new Set<SceneIdentity>();
    const needsPlacement = place.some(row => {
      const link = this.order.get(row.binding.identity);
      return link && (link.parent !== row.parent || link.next !== row.before);
    });
    if (!needsPlacement) return retained;
    // 未参与放置的兄弟是固定锚点；只能在同父、同锚点区间内免去移动
    const ranks = new Map(place.map((row, rank) => [row.binding.identity, rank] as const));
    const intervals = new Map<SceneIdentity, OutputRow>();
    for (const row of place) {
      const interval = (row.before && intervals.get(row.before)) ?? row;
      intervals.set(row.binding.identity, interval);
    }
    for (const row of place) {
      if (intervals.get(row.binding.identity) !== row) continue;
      let cursor = row.before ? this.order.get(row.before)?.previous : this.tails.get(row.parent);
      const oldRanks: Array<number> = [];
      while (cursor) {
        const rank = ranks.get(cursor);
        if (rank === undefined && !remove.has(cursor)) break;
        if (rank !== undefined && intervals.get(cursor) === row) oldRanks.push(rank);
        cursor = this.order.get(cursor)!.previous;
      }
      retainOrderedRows(oldRanks, place, retained);
    }
    return retained;
  }
}
