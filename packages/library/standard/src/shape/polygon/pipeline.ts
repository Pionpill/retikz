import type { IRPath } from '@retikz/core';
import { pointAtEllipseArcAngle } from '@retikz/math';

import { ShapeVertexAngleSchema, shapeVertexPath } from '../shared';
import type { IRPolygon } from './schema';

/** 将 Polygon 意图下沉为单一 Core Path */
export const lowerPolygon = (source: IRPolygon): IRPath => {
  const radius = 'radius' in source ? source.radius : source.sideLength / (2 * Math.sin(Math.PI / source.sides));
  const rotate = source.rotate ?? ShapeVertexAngleSchema.parse(undefined);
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
