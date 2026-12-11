import type { IRPath } from '@retikz/core';
import { pointAtEllipseArcAngle } from '@retikz/math';

import { DEFAULT_SHAPE_VERTEX_ANGLE, shapeVertexPath } from '../_shared';
import type { IRPolygon } from './schema';

/**
 * 将正多边形 IR 下沉为单一闭合 Core Path
 * @description 由 `radius` 或 `sideLength` 换算外接圆半径后，从 `rotate`（缺省为 `-90` 度）起沿屏幕顺时针等分圆周生成全部顶点，并串联为闭合折线路径；因为方向角已融入顶点坐标，输出路径不再重复携带 `rotate` 变换
 * @param source 正多边形的持久化 IR 输入
 * @returns 等价的闭合 Core `IRPath`
 */
export const lowerPolygon = (source: IRPolygon): IRPath => {
  const radius = 'radius' in source ? source.radius : source.sideLength / (2 * Math.sin(Math.PI / source.sides));
  const rotate = source.rotate ?? DEFAULT_SHAPE_VERTEX_ANGLE;
  const vertices = Array.from({ length: source.sides }, (_, index) =>
    pointAtEllipseArcAngle({
      center: source.center,
      radiusX: radius,
      radiusY: radius,
      angleDeg: rotate + (index * 360) / source.sides,
    }),
  );

  return shapeVertexPath(source, vertices);
};
