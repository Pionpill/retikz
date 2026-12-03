import { ellipse as mathEllipse } from '@retikz/math';
import type { infer as ZodInfer } from 'zod';
import { strictObject, enum as zodEnum } from 'zod';

import type { ScenePrimitive } from '../../contract';
import { defineShape } from '../../contract';
import { BuiltinShape } from '../../schemas';
import { CenterAnchor, ellipse, isDirectionalAnchor } from '../../shared';
import { ellipsePrimitiveStyle } from './style';

const ellipseParamsSchema = strictObject({
  circumscribe: zodEnum(['proportional', 'equal'])
    .optional()
    .describe(
      'Circumscription policy from the inner content box: "proportional" (per-axis ×√2, ellipse) or "equal" (isotropic, circle: r = diagonal half-length). Default "proportional".',
    ),
});

type EllipseParams = ZodInfer<typeof ellipseParamsSchema>;

/**
 * 内置椭圆节点形状定义
 * @description `circumscribe` 支持按内容盒比例外接（`'proportional'`）或等轴圆形外接（`'equal'`）；内置 `circle` 预设编译时即展开为等轴椭圆
 */
export const ellipseShape = defineShape<EllipseParams>({
  name: BuiltinShape.Ellipse,
  paramsSchema: ellipseParamsSchema,
  computeCircumscribedGeometry: (hw, hh, params) =>
    mathEllipse.circumscribedHalfAxes({ halfWidth: hw, halfHeight: hh }, params.circumscribe),
  computeBoundaryPoint: (r, toward) => mathEllipse.boundaryPoint(mathEllipse.inscribedInBox(r), toward),
  resolveAnchor: (r, name) => {
    if (name === CenterAnchor.Center) return undefined;
    return isDirectionalAnchor(name) ? ellipse.anchor(mathEllipse.inscribedInBox(r), name) : undefined;
  },
  computeEdgePoint: (r, side, t) => ellipse.edgePoint(mathEllipse.inscribedInBox(r), side, t),
  computeConnectionEnvelope: (r, kind) => {
    const halfWidth = r.width / 2;
    const halfHeight = r.height / 2;
    if (kind === 'circle') {
      const radius = Math.max(halfWidth, halfHeight);
      return { halfWidth: radius, halfHeight: radius };
    }

    return { halfWidth, halfHeight };
  },
  *emit(r, style, round): Iterable<ScenePrimitive> {
    yield {
      type: 'ellipse',
      cx: round(r.x),
      cy: round(r.y),
      rx: round(r.width / 2),
      ry: round(r.height / 2),
      ...ellipsePrimitiveStyle(style),
    };
  },
});
