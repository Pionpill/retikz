import type { Scene, ScenePrimitive } from '@retikz/core';
import { jsonStructuralEquals } from '@retikz/foundation';

import type { SceneIdentity } from '../../execute';
import type { WeaveLookup } from '../state';
import type { OutputOrderLink, OutputRow, PublishedRow, ScenePrimitiveOwn, SceneRootPatch } from './types';

/** group 的变换、裁剪等自身变化不消费子项内容 */
export const ownPrimitive = (primitive: ScenePrimitive): ScenePrimitiveOwn => {
  if (primitive.type !== 'group') return primitive;
  const { children, ...own } = primitive;
  void children;
  return own;
};

/** 收集相对上一版场景发生变化的根级绘图事实；全部未变时返回 undefined */
export const collectRootPatch = (before: Scene, after: Scene): SceneRootPatch | undefined => {
  const layoutChanged = !jsonStructuralEquals(before.layout, after.layout);
  const resourcesChanged = !jsonStructuralEquals(before.resources, after.resources);
  const animationsChanged = !jsonStructuralEquals(before.animations, after.animations);
  if (!layoutChanged && !resourcesChanged && !animationsChanged) return undefined;
  return {
    ...(layoutChanged ? { layout: after.layout } : {}),
    ...(resourcesChanged ? { resources: after.resources } : {}),
    ...(animationsChanged ? { animations: after.animations } : {}),
  };
};

/** 从旧顺序中保留最长的目标有序子序列；已保序的区间无需搜索 */
export const retainOrderedRows = (ranks: Array<number>, rows: Array<OutputRow>, retained: Set<SceneIdentity>) => {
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

/** 只检查变化的同级区间，未变锚点隔开的图元不能相互替代 */
export const collectRetainedPlacements = (
  place: Array<OutputRow>,
  remove: ReadonlyMap<SceneIdentity, PublishedRow>,
  order: WeaveLookup<SceneIdentity, OutputOrderLink>,
  tails: WeaveLookup<SceneIdentity, SceneIdentity>,
) => {
  const retained = new Set<SceneIdentity>();
  const needsPlacement = place.some(row => {
    const link = order.get(row.binding.identity);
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
    let cursor = row.before ? order.get(row.before)?.previous : tails.get(row.parent);
    const oldRanks: Array<number> = [];
    while (cursor) {
      const rank = ranks.get(cursor);
      if (rank === undefined && !remove.has(cursor)) break;
      if (rank !== undefined && intervals.get(cursor) === row) oldRanks.push(rank);
      cursor = order.get(cursor)!.previous;
    }
    retainOrderedRows(oldRanks, place, retained);
  }
  return retained;
};
