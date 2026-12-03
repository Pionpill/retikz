import { DEG_TO_RAD } from '@retikz/math';

import type { InputPathBoundaryLabel, PathDefinitionLabel, ScenePrimitive } from '../../../contract';
import { DEFAULT_BOUNDARY_LABEL } from '../../../resolve';
import type { IRPosition } from '../../../schemas';
import { placeLabelBox } from '../../text';
import { emitLabelPrimitive } from './emit';
import type { PathLabelContext } from './types';

/** 复用文字发射与测量，以独立边界轴和文字角度定位 */
export const emitBoundaryLabelPrimitive = (
  input: InputPathBoundaryLabel,
  canon: PathDefinitionLabel,
  context: PathLabelContext,
): { primitive: ScenePrimitive; boundsPoints: Array<IRPosition> } => {
  const { label, point, outward } = input;
  const base = emitLabelPrimitive(canon, { point: [0, 0], tangent: [1, 0] }, context);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of base.boundsPoints) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const width = maxX - minX;
  const height = maxY - minY;
  const origin: IRPosition = [(maxX + minX) / 2, (maxY + minY) / 2];
  const { center, rotateDeg: degrees } = placeLabelBox({
    label: { ...DEFAULT_BOUNDARY_LABEL, ...label },
    point,
    outward,
    tangent: [-outward[1], outward[0]],
    width,
    height,
    distance: label.distance ?? DEFAULT_BOUNDARY_LABEL.distance,
  });
  const rad = degrees * DEG_TO_RAD;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const boundsPoints = base.boundsPoints.map(([x, y]): IRPosition => [
    center[0] + (x - origin[0]) * cos - (y - origin[1]) * sin,
    center[1] + (x - origin[0]) * sin + (y - origin[1]) * cos,
  ]);
  const round = context.round;

  return {
    primitive: {
      type: 'group',
      transforms: [{ kind: 'translate', x: round(center[0]), y: round(center[1]) }],
      children: [
        {
          type: 'group',
          transforms: [{ kind: 'rotate', degrees: round(degrees), cx: 0, cy: 0 }],
          children: [
            {
              type: 'group',
              transforms: [{ kind: 'translate', x: round(-origin[0]), y: round(-origin[1]) }],
              children: [base.primitive],
            },
          ],
        },
      ],
    },
    boundsPoints,
  };
};
