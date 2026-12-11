import type { IRPath } from '@retikz/core';
import { pointAtEllipseArcAngle } from '@retikz/math';

import { DEFAULT_SHAPE_VERTEX_ANGLE, shapeVertexPath } from '../_shared';
import { StarInnerRatioSchema } from './schema';
import type { IRStar } from './schema';

const DEFAULT_STAR_INNER_RATIO = StarInnerRatioSchema.parse(undefined);

/** 将 Star 意图下沉为单一 Core Path */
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
