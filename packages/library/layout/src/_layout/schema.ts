import { BoxSpacingValueSchema, ChildSchema, LayoutAlignmentGuideDimension } from '@retikz/core';
import { NonBlankStringSchema, NonNegativeIntegerSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import { discriminatedUnion, enum as zodEnum, literal, number, strictObject, union } from 'zod';
import type { RefinementCtx, infer as ZodInfer, input as ZodInput } from 'zod';

import {
  LayoutAlignment,
  LayoutAxisSizeKind,
  LayoutDistribution,
  LayoutItemKind,
  LayoutOverflow,
  LayoutSpacingKind,
} from './constants';

/** 校验布局中相邻内容之间的非负物理间距 */
export const LayoutGapSchema = NonNegativeNumberSchema.describe('Non-negative physical gap in user units.');

/** 校验行列间距配置，接受单个统一数值或分别指定 `row` 与 `column` 的对象 */
export const LayoutRowColumnGapSchema = union([
  LayoutGapSchema.describe('Uniform physical gap applied to both rows and columns.'),
  strictObject({
    row: LayoutGapSchema.describe('Physical vertical gap between adjacent rows.'),
    column: LayoutGapSchema.describe('Physical horizontal gap between adjacent columns.'),
  }).describe('Independent physical row and column gaps.'),
]).describe('Physical row and column gaps; a number applies uniformly to both axes.');

const LayoutContentAxisSizeSchema = strictObject({
  kind: literal(LayoutAxisSizeKind.Content).describe('Discriminator for intrinsic content sizing.'),
  min: NonNegativeNumberSchema.optional().describe('Optional authored minimum allocation size.'),
  max: NonNegativeNumberSchema.optional().describe('Optional authored maximum allocation size.'),
});

const LayoutFixedAxisSizeSchema = strictObject({
  kind: literal(LayoutAxisSizeKind.Fixed).describe('Discriminator for fixed allocation sizing.'),
  value: NonNegativeNumberSchema.describe('Authored fixed allocation size.'),
});

const LayoutFillAxisSizeSchema = strictObject({
  kind: literal(LayoutAxisSizeKind.Fill).describe('Discriminator for filling finite parent allocation.'),
  min: NonNegativeNumberSchema.optional().describe('Optional authored minimum allocation size.'),
  max: NonNegativeNumberSchema.optional().describe('Optional authored maximum allocation size.'),
});

/** 校验单轴的内容、固定或填充尺寸策略，并确保可选下限 `min` 不大于上限 `max` */
export const LayoutAxisSizeSchema = discriminatedUnion('kind', [
  LayoutContentAxisSizeSchema,
  LayoutFixedAxisSizeSchema,
  LayoutFillAxisSizeSchema,
])
  .superRefine((value, context) => {
    if ('min' in value && value.min !== undefined && value.max !== undefined && value.min > value.max) {
      context.addIssue({
        code: 'custom',
        path: ['max'],
        message: 'max must be greater than or equal to min.',
      });
    }
  })
  .describe('Physical-axis allocation size policy for a Layout container.');

/** 校验水平与垂直双轴尺寸策略，省略时双轴均默认采用内容尺寸策略 */
export const LayoutSizeSchema = strictObject({
  x: LayoutAxisSizeSchema.default({ kind: LayoutAxisSizeKind.Content }).describe('Horizontal allocation size policy.'),
  y: LayoutAxisSizeSchema.default({ kind: LayoutAxisSizeKind.Content }).describe('Vertical allocation size policy.'),
})
  .default({ x: { kind: LayoutAxisSizeKind.Content }, y: { kind: LayoutAxisSizeKind.Content } })
  .describe('Physical x and y allocation size policies.');

/** 校验容器视觉溢出策略，决定超出分配边界的内容保持可见或被裁剪 */
export const LayoutOverflowSchema = zodEnum(LayoutOverflow).describe(
  'Whether visual overflow remains visible or is clipped to the container allocation.',
);

/** 校验布局容器共用的尺寸策略、内边距与视觉溢出配置 */
export const LayoutContainerBoxSchema = strictObject({
  size: LayoutSizeSchema.describe('Container allocation size including padding.'),
  padding: BoxSpacingValueSchema.default(0).describe('Insets from allocation box to content box.'),
  overflow: LayoutOverflowSchema.default(LayoutOverflow.Visible).describe('Container visual overflow policy.'),
}).describe('Shared Box contract for Layout containers.');

/** 校验子项在物理轴上的对齐方式，包含起止边、居中、拉伸及基线对齐 */
export const LayoutAlignmentSchema = zodEnum(LayoutAlignment).describe(
  'Item alignment including optional baseline-aware variants.',
);

/** 校验不含基线对齐变体的子项边缘对齐方式 */
export const LayoutEdgeAlignmentSchema = zodEnum([
  LayoutAlignment.Start,
  LayoutAlignment.Center,
  LayoutAlignment.End,
  LayoutAlignment.Stretch,
]).describe('Edge alignment without baseline variants.');

/** 校验沿单条物理轴分配正负剩余空间的策略 */
export const LayoutDistributionSchema = zodEnum(LayoutDistribution).describe(
  'Distribution of positive or negative free space along one physical axis.',
);

/** 校验布局子项共用的容器类型标识、可选局部键、子节点与外边距配置 */
export const LayoutItemBaseSchema = strictObject({
  kind: zodEnum(LayoutItemKind).describe('Discriminator selecting the owning Layout container.'),
  key: NonBlankStringSchema.optional().describe('Optional container-local stable authored item identity.'),
  child: ChildSchema.describe('JSON-safe Core child laid out by the container.'),
  margin: BoxSpacingValueSchema.default(0).describe('Item margin outside the parent allocation slot.'),
}).describe('Shared JSON-safe child item contract for Layouts.');

const LayoutArtifactTranslationSchema = strictObject({
  x: number().describe('Finite container-local horizontal translation applied to the child.'),
  y: number().describe('Finite container-local vertical translation applied to the child.'),
});

/** 校验容器局部坐标系中的有限矩形，要求原点有限且宽高非负 */
export const LayoutArtifactRectSchema = strictObject({
  x: number().describe('Finite container-local horizontal origin.'),
  y: number().describe('Finite container-local vertical origin.'),
  width: NonNegativeNumberSchema.describe('Finite non-negative rectangle width.'),
  height: NonNegativeNumberSchema.describe('Finite non-negative rectangle height.'),
}).describe('Finite rectangle in the current layout container allocation coordinate.');

/** 校验布局求解产出的单个固定间距或分布间距区域 */
export const LayoutSpacingArtifactSchema = strictObject({
  kind: zodEnum(LayoutSpacingKind).describe('Spacing semantic discriminator.'),
  axis: zodEnum(LayoutAlignmentGuideDimension).describe('Physical main axis of the spacing segment.'),
  bounds: LayoutArtifactRectSchema.describe('Spacing segment in container allocation coordinates.'),
}).describe('Resolved fixed gap or distributed free-space segment.');

/** 校验单个布局子项的标识、作者顺序、槽位边界、实际边界与平移量产物 */
export const LayoutArtifactItemBaseSchema = strictObject({
  key: NonBlankStringSchema.describe('Container-local effective item identity.'),
  sourceIndex: NonNegativeIntegerSchema.describe('Zero-based authored item order.'),
  marginBounds: LayoutArtifactRectSchema.describe('Assigned slot expanded by resolved item margins.'),
  slotBounds: LayoutArtifactRectSchema.describe('Final parent-assigned child slot without margins.'),
  allocationBounds: LayoutArtifactRectSchema.describe('Translated real child allocation bounds.'),
  visualBounds: LayoutArtifactRectSchema.describe('Translated conservative child visual bounds.'),
  translation: LayoutArtifactTranslationSchema.describe('Final translation applied before replay.'),
}).describe('Shared observable placement result for one authored layout item.');

/** 校验布局容器解析后的分配区域与内容区域几何产物 */
export const LayoutArtifactContainerSchema = strictObject({
  allocationBounds: LayoutArtifactRectSchema.describe('Resolved container allocation rectangle.'),
  contentBounds: LayoutArtifactRectSchema.describe('Container content rectangle after padding.'),
}).describe('Shared observable geometry for one resolved layout container.');

/**
 * 在 Zod 校验阶段检查容器直属子项中显式声明的 `key` 是否重复
 * @description 发现重复键时向校验上下文追加指向对应子项 `key` 字段的自定义错误
 * @param children 容器的直属子项列表
 * @param context Zod 细化校验上下文，用于记录重复键错误
 * @param layoutName 所属布局容器名称，用于拼装错误提示信息
 */
export const refineUniqueLayoutItemKeys = (
  children: ReadonlyArray<{ key?: string }>,
  context: RefinementCtx,
  layoutName: string,
): void => {
  const seen = new Set<string>();
  children.forEach((item, index) => {
    if (item.key !== undefined && seen.has(item.key)) {
      context.addIssue({
        code: 'custom',
        path: ['children', index, 'key'],
        message: `Duplicate ${layoutName} item key '${item.key}'.`,
      });
    }

    if (item.key !== undefined) seen.add(item.key);
  });
};

/** 布局容器单轴尺寸策略的持久化 IR 类型 */
export type IRLayoutAxisSize = ZodInput<typeof LayoutAxisSizeSchema>;

/** 布局容器双轴尺寸策略的持久化 IR 类型 */
export type IRLayoutSize = ZodInput<typeof LayoutSizeSchema>;

/** 布局容器通用盒模型配置的持久化 IR 类型 */
export type IRLayoutContainerBox = ZodInput<typeof LayoutContainerBoxSchema>;

/** 布局子项通用字段的持久化 IR 类型 */
export type IRLayoutItemBase = Omit<ZodInput<typeof LayoutItemBaseSchema>, 'child'> &
  Pick<ZodInfer<typeof LayoutItemBaseSchema>, 'child'>;

/** 不包含基线对齐变体的物理边对齐方式 */
export type LayoutEdgeAlignment = Exclude<
  LayoutAlignment,
  typeof LayoutAlignment.FirstBaseline | typeof LayoutAlignment.LastBaseline
>;

/** 容器局部坐标系下的布局产物矩形 */
export type LayoutArtifactRect = ZodInfer<typeof LayoutArtifactRectSchema>;

/** 布局产物中记录的固定间距或分布间距区域 */
export type LayoutSpacingArtifact = ZodInfer<typeof LayoutSpacingArtifactSchema>;

/** 各类布局容器子项共用的定位与边界观测产物 */
export type LayoutArtifactItemBase = ZodInfer<typeof LayoutArtifactItemBaseSchema>;

/** 各类布局容器共用的分配区域与内容区域观测产物 */
export type LayoutArtifactContainer = ZodInfer<typeof LayoutArtifactContainerSchema>;
