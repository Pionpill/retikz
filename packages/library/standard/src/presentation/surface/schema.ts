import {
  BoxSpacingValueSchema,
  ChildSchema,
  CompositeBaseSchema,
  GraphicColorSchema,
  GraphicOpacitySchema,
  PathStrokeSchema,
  PaintValueSchema,
  ScopePropsSchema,
} from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { LayoutOverflow, LayoutOverflowSchema } from '@retikz/layout';
import { literal, strictObject } from 'zod';
import type { infer as ZodInfer, input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';

/** Surface composite 的稳定类型名 */
export const SURFACE_TYPE = 'surface' as const;

/** 校验覆盖 Surface 完整分配区域的背景填充 */
export const SurfaceBackgroundSchema = strictObject({
  fill: PaintValueSchema.describe('Fill paint covering the complete Surface allocation box.'),
  ...GraphicOpacitySchema.shape,
}).describe('Optional fill appearance for the Surface allocation box.');

/** 校验 Surface 边框的颜色、透明度与描边配置 */
export const SurfaceBorderSchema = strictObject({
  ...GraphicColorSchema.shape,
  ...GraphicOpacitySchema.shape,
  ...PathStrokeSchema.shape,
}).describe('Optional stroke appearance drawn on the Surface allocation boundary.');

/** 校验单个绘图子项的背景、内边距、边框、圆角与溢出包装配置 */
export const SurfaceSchema = CompositeBaseSchema.extend({
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal(SURFACE_TYPE).describe('Composite type for a single arbitrary-child presentation surface.'),
  ...ScopePropsSchema.shape,
  child: ChildSchema.describe('The one JSON-safe Core or Tier 2 child wrapped by this Surface.'),
  padding: BoxSpacingValueSchema.default(0).describe('Padding between the Surface boundary and its child.'),
  overflow: LayoutOverflowSchema.default(LayoutOverflow.Visible).describe(
    'Whether child visual overflow remains visible or is clipped.',
  ),
  background: SurfaceBackgroundSchema.optional(),
  border: SurfaceBorderSchema.optional(),
  cornerRadius: NonNegativeNumberSchema.default(0).describe('Shared non-negative boundary radius in user units.'),
});

/** 稀疏持久化 Standard Surface composite */
export type IRSurface = Omit<ZodInput<typeof SurfaceSchema>, keyof IRScopeProps | 'child'> &
  IRScopeProps &
  Pick<ZodInfer<typeof SurfaceSchema>, 'child'>;
