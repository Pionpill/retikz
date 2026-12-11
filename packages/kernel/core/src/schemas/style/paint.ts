import type { ValueOf } from '@retikz/foundation';
import {
  createOpenStringSchema,
  NormalizedFractionSchema,
  PositiveNumberSchema,
  NonNegativeIntegerSchema,
  NonNegativeNumberSchema,
  NonBlankStringSchema,
} from '@retikz/foundation';
import {
  lazy,
  literal,
  array,
  number,
  tuple,
  strictObject,
  boolean,
  enum as zodEnum,
  discriminatedUnion,
  union,
} from 'zod';
import type { ZodType, infer as ZodInfer } from 'zod';

import { CssColorSchema, OpacitySchema } from './color';
import { PathFillRuleSchema } from './fill-rule';
import {
  ContextualColorSchema,
  GraphicEffectsSchema,
  GraphicOpacityValueSchema,
  StrokeWidthSchema,
  StrokeDashPatternSchema,
  StrokeDashOffsetSchema,
  PathLineCapSchema,
  PathLineJoinSchema,
} from './graphic';

/** 单个 Pattern tile 允许展开的最大线型周期，限制 motif 数量与编译期内存 */
const MAX_PATTERN_LINE_STYLE_PERIOD = 512;

/** 内置图案：平行线、圆点和网格 */
export const BuiltinPatternShape = {
  Lines: 'lines',
  Dots: 'dots',
  Grid: 'grid',
} as const;

/** 内置图案名称 */
export type BuiltinPatternShape = ValueOf<typeof BuiltinPatternShape>;

/** 图片填充到目标形状的适配方式 */
export const ImageFit = {
  /** 拉伸图片填满目标区域 */
  Fill: 'fill',
  /** 保持比例完整显示在目标区域内 */
  Contain: 'contain',
  /** 保持比例覆盖目标区域，允许裁切 */
  Cover: 'cover',
} as const;

/** 图片填充适配方式取值 */
export type ImageFit = ValueOf<typeof ImageFit>;

/** Core 内置 pattern motif 与自定义注册名共享的开放名称 schema */
export const PatternShapeNameSchema = createOpenStringSchema(BuiltinPatternShape).describe(
  'Pattern motif provider name: a Core built-in or a custom name registered via CompileOptions.patterns.',
);

/** 校验渐变色标的归一化位置、CSS 颜色与可选透明度 */
export const GradientStopSchema = strictObject({
  offset: NormalizedFractionSchema.describe('Stop position along the gradient axis.'),
  color: CssColorSchema.describe('CSS color for this stop.'),
  opacity: OpacitySchema.optional().describe('Opacity of this stop.'),
});

/** 校验至少含两个色标的线性渐变及可选方向角 */
export const LinearGradientPaintSchema = strictObject({
  kind: literal('linearGradient'),
  stops: array(GradientStopSchema).min(2),
  angle: number()
    .optional()
    .describe('Gradient direction angle in degrees. Omitted fields use the paint backend default.'),
});

/** 校验径向渐变；中心与半径采用对象包围盒坐标 */
export const RadialGradientPaintSchema = strictObject({
  kind: literal('radialGradient'),
  stops: array(GradientStopSchema).min(2),
  center: tuple([number(), number()])
    .optional()
    .describe('Center in object-bounding-box coordinates. Omitted fields use [0.5, 0.5].'),
  radius: PositiveNumberSchema.optional().describe('Radius in object-bounding-box units. Omitted fields use 0.5.'),
});

/** 校验锥形渐变的色标、中心及起始角 */
export const ConicGradientPaintSchema = strictObject({
  kind: literal('conicGradient'),
  stops: array(GradientStopSchema).min(2),
  center: tuple([number(), number()])
    .optional()
    .describe('Center in object-bounding-box coordinates. Omitted fields use [0.5, 0.5].'),
  angle: number().optional().describe('Start angle in degrees. Omitted fields use 0.'),
});

/** 校验线状图案的局部样式覆盖；显式虚线序列优先于预设 */
const PatternLineFieldsSchema = strictObject({
  opacity: OpacitySchema.optional(),
  shadow: lazy(() => GraphicEffectsSchema.shape.shadow),
  blendMode: lazy(() => GraphicEffectsSchema.shape.blendMode),
  color: CssColorSchema.optional().describe('Line motif color override.'),
  strokeWidth: lazy(() => StrokeWidthSchema)
    .optional()
    .describe('Line motif stroke width override in user units.'),
  dashed: boolean().optional().describe('Dashed preset override. Explicit `dashPattern` takes precedence.'),
  dotted: boolean().optional().describe('Dotted preset override. Explicit `dashPattern` and `dashed` take precedence.'),
  dashPattern: lazy(() => StrokeDashPatternSchema)
    .optional()
    .describe('Explicit line motif dash pattern override; takes precedence over presets.'),
  dashOffset: lazy(() => StrokeDashOffsetSchema)
    .optional()
    .describe('Line motif dash offset override in user units.'),
  lineCap: lazy(() => PathLineCapSchema)
    .optional()
    .describe('Line motif endpoint cap override.'),
  lineJoin: lazy(() => PathLineJoinSchema)
    .optional()
    .describe('Line motif corner join override.'),
});

/** 校验图案填充的提供者名称、基础尺寸及样式覆盖 */
const PatternFieldsSchema = strictObject({
  fillRule: PathFillRuleSchema.optional(),
  opacity: lazy(() => GraphicOpacityValueSchema).optional(),
  shadow: PatternLineFieldsSchema.shape.shadow,
  blendMode: PatternLineFieldsSchema.shape.blendMode,
  radius: NonNegativeNumberSchema.optional().describe(
    'Dot radius in user units; defaults to one fifth of the tile size.',
  ),
  kind: literal('pattern'),
  shape: PatternShapeNameSchema.describe(
    'Pattern motif provider name. Built-ins are `lines`, `dots`, and `grid`; custom names must be registered via CompileOptions.patterns.',
  ),
  color: PatternLineFieldsSchema.shape.color.describe('Motif color; any CSS color, defaults to `currentColor`'),
  background: CssColorSchema.optional().describe('Tile background fill; omitted = transparent'),
  size: PositiveNumberSchema.optional().describe(
    'Base motif size or spacing in user units; the definition may emit a different final tile size. Defaults to the definition value or 8.',
  ),
  strokeWidth: PatternLineFieldsSchema.shape.strokeWidth.describe(
    'Motif stroke width in user units; independent of the dot radius.',
  ),
  dashed: PatternLineFieldsSchema.shape.dashed.describe(
    'Dashed line-motif preset. Explicit `dashPattern` takes precedence.',
  ),
  dotted: PatternLineFieldsSchema.shape.dotted.describe(
    'Dotted line-motif preset. Explicit `dashPattern` and `dashed` take precedence.',
  ),
  dashPattern: PatternLineFieldsSchema.shape.dashPattern.describe(
    'Explicit line-motif dash pattern; overrides `dashed` and `dotted`.',
  ),
  dashOffset: PatternLineFieldsSchema.shape.dashOffset.describe('Line-motif dash offset in user units.'),
  lineCap: PatternLineFieldsSchema.shape.lineCap.describe('Line-motif stroke endpoint cap.'),
  lineJoin: PatternLineFieldsSchema.shape.lineJoin.describe('Line-motif stroke corner join.'),
  rotation: number().optional().describe('Rotate the whole pattern, in degrees'),
});

const MotifPaintSchema: ZodType<NestedPaint, NestedPaint> = lazy(() => union([ContextualColorSchema, PaintSchema]));

/** 局部线型可以使用已注册的绘制资源 */
export const PatternLineStyleSchema = PatternLineFieldsSchema.extend({ stroke: MotifPaintSchema.optional() });

/** 校验图案样式周期中某个零基槽位的局部覆盖 */
export const PatternLineStyleOverrideSchema = strictObject({
  index: NonNegativeIntegerSchema.describe('Zero-based line index within the style cycle.'),
  style: PatternLineStyleSchema.describe('Partial line style applied at this cycle index.'),
});

/** 校验重复线样式周期，拒绝重复或超出周期的槽位下标 */
export const PatternLineStyleCycleSchema = strictObject({
  period: number()
    .int()
    .min(2)
    .max(MAX_PATTERN_LINE_STYLE_PERIOD)
    .describe('Number of adjacent line slots before the cycle repeats.'),
  overrides: array(PatternLineStyleOverrideSchema)
    .min(1)
    .describe('Sparse line-style overrides keyed by zero-based cycle index.'),
})
  .superRefine((cycle, context) => {
    const seen = new Set<number>();
    cycle.overrides.forEach((override, overrideIndex) => {
      if (override.index >= cycle.period) {
        context.addIssue({
          code: 'custom',
          message: `Cycle index must be less than period (${cycle.period}).`,
          path: ['overrides', overrideIndex, 'index'],
        });
      }

      if (seen.has(override.index)) {
        context.addIssue({
          code: 'custom',
          message: `Cycle index ${override.index} must be unique.`,
          path: ['overrides', overrideIndex, 'index'],
        });
      }

      seen.add(override.index);
    });
  })
  .describe('Sparse repeating line-style cycle.');

/** 图案的 motif 绘制通道及方向性覆盖 */
export const PatternPaintSchema = PatternFieldsSchema.extend({
  fill: MotifPaintSchema.optional(),
  stroke: MotifPaintSchema.optional(),
  horizontalStyle: PatternLineStyleSchema.optional().describe(
    'Horizontal grid lines inherit the pattern stroke. Override stroke here to replace it; color is only a fallback.',
  ),
  verticalStyle: PatternLineStyleSchema.optional().describe('Partial line-style override for vertical grid motifs.'),
  lineStyleCycle: PatternLineStyleCycleSchema.optional().describe(
    'Sparse repeating style cycle for adjacent line motifs.',
  ),
}).describe('Pattern paint: fill and stroke paint the motifs (dot interiors and outlines), not the host shape.');

/** 校验以图片填充形状的资源地址与适配方式 */
export const ImagePaintSchema = strictObject({
  kind: literal('image'),
  href: NonBlankStringSchema.describe('Image URL (http(s) or data URI)'),
  fit: zodEnum(ImageFit)
    .optional()
    .describe('How the image maps to the shape: `fill` (stretch) / `contain` / `cover`. Default `cover`'),
}).describe('Image paint server (fills the shape with an image)');

/** 校验渐变、图案或图片资源描述；纯色由填充或描边字符串表达 */
export const PaintSchema = discriminatedUnion('kind', [
  LinearGradientPaintSchema,
  RadialGradientPaintSchema,
  ConicGradientPaintSchema,
  PatternPaintSchema,
  ImagePaintSchema,
]).describe('Use a plain color on fill or stroke for solid paint.');

type NestedPaint = ZodInfer<typeof ContextualColorSchema> | IRPaint;

/** 渐变 stop 类型 */
export type IRGradientStop = ZodInfer<typeof GradientStopSchema>;

/** 图案中可覆盖的单条线型，描边可引用嵌套 paint */
export type IRPatternLineStyle = ZodInfer<typeof PatternLineFieldsSchema> & { stroke?: NestedPaint };

/** 图案实例；显式递归边界使嵌套 paint 的输入与输出类型一致 */
export type IRPatternPaint = ZodInfer<typeof PatternFieldsSchema> & {
  fill?: NestedPaint;
  stroke?: NestedPaint;
  horizontalStyle?: IRPatternLineStyle;
  verticalStyle?: IRPatternLineStyle;
  lineStyleCycle?: { period: number; overrides: Array<{ index: number; style: IRPatternLineStyle }> };
};

/** Pattern 相邻线条的稀疏周期样式 */
export type IRPatternLineStyleCycle = ZodInfer<typeof PatternLineStyleCycleSchema>;

/** Paint server 规格类型（渐变 / 图案 / 图片） */
export type IRPaint =
  | ZodInfer<
      | typeof LinearGradientPaintSchema
      | typeof RadialGradientPaintSchema
      | typeof ConicGradientPaintSchema
      | typeof ImagePaintSchema
    >
  | IRPatternPaint;
