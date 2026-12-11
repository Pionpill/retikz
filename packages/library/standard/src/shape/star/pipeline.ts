import type { IRPath } from '@retikz/core';
import { pointAtEllipseArcAngle } from '@retikz/math';

import { DEFAULT_SHAPE_VERTEX_ANGLE, shapeVertexPath } from '../_shared';
import { StarInnerRatioSchema } from './schema';
import type { IRStar } from './schema';

const DEFAULT_STAR_INNER_RATIO = StarInnerRatioSchema.parse(undefined);

/**
 * 将星形 IR 下沉为单一闭合 Core Path
 * @description 根据 `innerRadius` 或 `outerRadius * innerRatio`（`innerRatio` 缺省为 `0.5`）计算内半径，从 `rotate`（缺省为 `-90` 度）起沿屏幕顺时针每隔 `180 / points` 度交替生成外顶点与内顶点并串联为闭合折线路径；因为方向角已融入顶点坐标，输出路径不再重复携带 `rotate` 变换
 * @param source 星形多边形的持久化 IR 输入
 * @returns 等价的闭合 Core `IRPath`
 */
export const lowerStar = (source: IRStar): IRPath => {
  const innerRadius =
    'innerRadius' in source ? source.innerRadius : source.outerRadius * (source.innerRatio ?? DEFAULT_STAR_INNER_RATIO);
  const rotate = source.rotate ?? DEFAULT_SHAPE_VERTEX_ANGLE;
  const vertices = Array.from({ length: source.points * 2 }, (_, index) => {
    const radius = index % 2 === 0 ? source.outerRadius : innerRadius;
    return pointAtEllipseArcAngle({
      center: source.center,
      radiusX: radius,
      radiusY: radius,
      angleDeg: rotate + (index * 180) / source.points,
    });
  });

  return shapeVertexPath(source, vertices);
};
