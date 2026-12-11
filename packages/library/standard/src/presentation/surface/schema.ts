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

/** 承托面板复合节点的固定类型标识 */
export const SURFACE_TYPE = 'surface' as const;

/** 承托面板背景填充校验 schema，定义覆盖整个分配区域的填充颜色或画笔与透明度 */
export const SurfaceBackgroundSchema = strictObject({
  /** 覆盖承托面板完整分配区域的填充色或画笔 */
  fill: PaintValueSchema.describe('Fill paint covering the complete Surface allocation box.'),
  ...GraphicOpacitySchema.shape,
}).describe('Optional fill appearance for the Surface allocation box.');

/** 承托面板边框外观校验 schema，定义绘制在分配边界上的描边颜色、透明度与线型 */
export const SurfaceBorderSchema = strictObject({
  ...GraphicColorSchema.shape,
  ...GraphicOpacitySchema.shape,
  ...PathStrokeSchema.shape,
}).describe('Optional stroke appearance drawn on the Surface allocation boundary.');

/** 承托面板复合节点校验 schema，为单个子画布或图元提供内边距、背景、边框、圆角与溢出裁剪包装 */
export const SurfaceSchema = CompositeBaseSchema.extend({
  /** 复合节点命名空间，固定为标准库命名空间 */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合节点类型标识，固定为 `SURFACE_TYPE` */
  type: literal(SURFACE_TYPE).describe('Composite type for a single arbitrary-child presentation surface.'),
  ...ScopePropsSchema.shape,
  /** 被承托面板包裹的单个可序列化核心或高层子元素 */
  child: ChildSchema.describe('The one JSON-safe Core or Tier 2 child wrapped by this Surface.'),
  /**
   * 面板外边界与内部子元素之间的内边距
   *
   * @default 0
   */
  padding: BoxSpacingValueSchema.default(0).describe('Padding between the Surface boundary and its child.'),
  /**
   * 子元素视觉内容超出面板圆角边界时的处理方式，可选保持可见或按边界裁剪
   *
   * @default LayoutOverflow.Visible
   */
  overflow: LayoutOverflowSchema.default(LayoutOverflow.Visible).describe(
    'Whether child visual overflow remains visible or is clipped.',
  ),
  /** 可选的背景填充配置，绘制在内容层之下 */
  background: SurfaceBackgroundSchema.optional(),
  /** 可选的边框描边配置，绘制在内容层之上 */
  border: SurfaceBorderSchema.optional(),
  /**
   * 面板背景、边框与溢出裁剪共用的圆角半径（用户坐标单位），实际绘制时自动限制不超过宽高的一半
   *
   * @default 0
   */
  cornerRadius: NonNegativeNumberSchema.default(0).describe('Shared non-negative boundary radius in user units.'),
});

/** 标准承托面板复合节点的可序列化 IR 类型，允许省略带有默认值的盒模型字段 */
export type IRSurface = Omit<ZodInput<typeof SurfaceSchema>, keyof IRScopeProps | 'child'> &
  IRScopeProps &
  Pick<ZodInfer<typeof SurfaceSchema>, 'child'>;
