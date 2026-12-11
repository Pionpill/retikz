import { RetikzPlotError } from '../../../error';
import type { IRPlotAxisGuide } from '../../../schemas';
import { AxisCardinalSide, AxisPlacementKind } from '../../../schemas';

/**
 * guide 维度到坐标角色的映射函数
 * @description cartesian / custom coordinate 的 guide.dimension 可直接作为角色；polar 会把 x/y 分别映射为 angular/radial，
 *   从而禁止同时声明两个指向同一极坐标角色的 axis
 */
export type AxisRoleOf = (dimension: string) => string;

/**
 * 返回原点坐标轴未显式指定 `tickSide` 时的默认刻度侧
 * @param dimension 坐标轴绑定的维度或角色名
 * @returns `x` 维度默认返回 `bottom`，其余维度默认返回 `left`
 */
export const defaultOriginAxisTickSideOf = (dimension: string): AxisCardinalSide =>
  dimension === 'x' ? AxisCardinalSide.Bottom : AxisCardinalSide.Left;

/**
 * 计算坐标轴放置位置的归一化唯一键（`offset` 仅作几何位移，不参与唯一性判定）
 * @param guide 坐标轴引导组件配置
 * @param roleOf 将 `guide.dimension` 归一化为坐标角色的映射函数，默认原样返回
 * @returns 用于检测同位置重复坐标轴的归一化键
 */
export const axisPlacementKeyOf = (guide: IRPlotAxisGuide, roleOf: AxisRoleOf = dimension => dimension): string => {
  const role = roleOf(guide.dimension);
  const placement = guide.placement;
  if (placement === undefined || placement.kind === AxisPlacementKind.Auto) return `${role}:auto`;
  if (placement.kind === AxisPlacementKind.Side) return `${role}:side:${placement.side}`;
  if (placement.kind === AxisPlacementKind.Origin) {
    return `${role}:origin:${String(placement.origin ?? 0)}:${placement.tickSide ?? defaultOriginAxisTickSideOf(role)}`;
  }

  return `${role}:edge:${placement.edge}`;
};

/**
 * 校验同一坐标角色与放置位置上至多只声明一根坐标轴
 * @description 同一角色可放置在不同边或原生边上，仅完全相同的归一化放置键视为重复
 * @param guides 当前视图内的坐标轴引导组件列表
 * @param roleOf 将 `guide.dimension` 归一化为坐标角色的映射函数，默认原样返回
 * @throws {RetikzPlotError} 当存在两根坐标轴生成相同放置键时抛出
 */
export const assertUniqueAxisPlacement = (
  guides: ReadonlyArray<IRPlotAxisGuide>,
  roleOf: AxisRoleOf = dimension => dimension,
): void => {
  const seen = new Set<string>();

  for (const guide of guides) {
    const key = axisPlacementKeyOf(guide, roleOf);
    if (seen.has(key)) {
      throw new RetikzPlotError(
        `plot: duplicate axis for placement "${key}"; one axis per coordinate role and placement`,
      );
    }

    seen.add(key);
  }
};
