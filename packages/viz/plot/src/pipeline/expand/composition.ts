import type { IRChild, IRNode, IRPathBase, IRScope } from '@retikz/core';
import type { JsonObject } from '@retikz/foundation';

import type { DimensionRole } from '../../contract';
import { RetikzPlotError } from '../../error';
import { isAxisGuide } from '../../resolve/composition';
import type { IRPlotAxisGuide, IRPlotGuide } from '../../schemas';

const mergeContextMeta = (meta: JsonObject | undefined, context: JsonObject): JsonObject => ({
  ...(meta ?? {}),
  ...context,
});

const isIRScope = (child: IRChild): child is IRScope => child.type === 'scope' && 'children' in child;

const isIRNode = (child: IRChild): child is IRNode => child.type === 'node' && 'position' in child;

const isIRPath = (child: IRChild): child is IRPathBase => child.type === 'path' && 'children' in child;

/** 关闭 axis guide 的 grid 输出，同时保留其它 guide 字段 */
export const withoutAxisGrid = (guides: ReadonlyArray<IRPlotGuide>): Array<IRPlotGuide> =>
  guides.map(guide => (isAxisGuide(guide) && guide.grid !== undefined ? { ...guide, grid: false } : guide));

/** 为指定 scope 启用 axis grid */
export const withEnabledAxisGrid = (guide: IRPlotAxisGuide, coordinateView: string | undefined): IRPlotAxisGuide => ({
  ...guide,
  ...(coordinateView !== undefined ? { coordinateView } : {}),
  grid: guide.grid === undefined || guide.grid === false ? true : guide.grid,
});

/**
 * 求两个同角色投影区间的交集并保持原区间方向；无剩余可绘区间时抛出错误
 * @param currentRange 当前投影区间
 * @param candidateRange 候选投影区间
 * @param role 维度角色名
 * @param scopeId 坐标视图作用域 ID
 * @returns 保持原方向的交集区间
 * @throws {RetikzPlotError} 交集为空导致没有剩余可绘区间时抛出
 */
export const intersectContainmentRanges = (
  currentRange: readonly [number, number],
  candidateRange: readonly [number, number],
  role: DimensionRole,
  scopeId: string,
): readonly [number, number] => {
  const low = Math.max(Math.min(...currentRange), Math.min(...candidateRange));
  const high = Math.min(Math.max(...currentRange), Math.max(...candidateRange));
  if (low >= high) {
    throw new RetikzPlotError(
      `plot: position adjustment containment leaves no drawable range for role "${role}" in coordinate view "${scopeId}"`,
    );
  }

  return currentRange[0] <= currentRange[1] ? [low, high] : [high, low];
};

/**
 * 把坐标作用域上下文递归写入下沉产物的元数据，保留输入子图类型
 * @template TChild 输入与返回的 `IRChild` 子类型
 * @param child 待附加元数据的子图节点
 * @param context 需要合并到 `meta` 的上下文对象
 * @returns 合并上下文元数据后的子图节点
 */
export const withScopeContext = <TChild extends IRChild>(child: TChild, context: JsonObject): TChild => {
  if (Object.keys(context).length === 0) return child;
  if (isIRScope(child)) {
    return {
      ...child,
      meta: mergeContextMeta(child.meta, context),
      children: child.children.map(item => withScopeContext(item, context)),
    };
  }

  if (isIRNode(child)) return { ...child, meta: mergeContextMeta(child.meta, context) };
  if (isIRPath(child)) return { ...child, meta: mergeContextMeta(child.meta, context) };

  return child;
};
