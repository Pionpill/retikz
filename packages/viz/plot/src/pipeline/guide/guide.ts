import type { GuideContext, LoweredGuide, ProvenanceContext } from '../../contract';
import { RetikzPlotError } from '../../error';
import type { IRPlotAxisGuide } from '../../schemas';
import { AxisPlacementKind } from '../../schemas';
import { assertNoCartesianOnlyAxisLineGeometry } from './axis-shared';
import { lowerCartesianGuide } from './cartesian-axis';
import { lowerAngularAxis, lowerRadialAxis } from './polar-axis';

/** 某 dimension 是否为 primary 角色（cartesian x / polar angle）；否则 secondary（y / radius） */
const isPrimaryDimension = (dimension: string): boolean => dimension === 'x';

/**
 * 把一个 axis guide 下沉成网格层 + 轴层（各自一层 core scope；样式上提到 scope）
 * @description 按坐标帧分支：polar（ctx.frame 存在）按维度角色走 angular（外圆弧 + 圆周刻度 / 标签 + 角向辐条 grid）
 *   或 radial（辐条轴 + 同心环 grid）；否则走 cartesian 直线轴 / 网格。
 *   下沉目标统一是 core Node（标签）+ Path（直段 / arc step）。id → 轴层 scope.id（anchor 预留）
 */
export const lowerGuide = (guide: IRPlotAxisGuide, ctx: GuideContext, context?: ProvenanceContext): LoweredGuide => {
  if (ctx.frame) {
    assertNoCartesianOnlyAxisLineGeometry(guide);
  }

  if (guide.placement?.kind === AxisPlacementKind.Origin && ctx.frame) {
    throw new RetikzPlotError('plot: origin axis placement is only supported for cartesian axes');
  }

  if (ctx.frame) {
    return isPrimaryDimension(guide.dimension)
      ? lowerAngularAxis(guide, ctx, ctx.frame, context)
      : lowerRadialAxis(guide, ctx, ctx.frame, context);
  }

  return lowerCartesianGuide(guide, ctx, context);
};
