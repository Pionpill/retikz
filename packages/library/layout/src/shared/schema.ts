import { BoxSpacingValueSchema, ChildSchema, LayoutAlignmentGuideDimension } from '@retikz/core';
import { NonBlankStringSchema, NonNegativeIntegerSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import type { RefinementCtx } from 'zod';
import { boolean, discriminatedUnion, enum as zodEnum, literal, number, strictObject, union } from 'zod';

import {
  LayoutAlignment,
  LayoutAxisSizeKind,
  LayoutDistribution,
  LayoutItemKind,
  LayoutOverflow,
  LayoutSpacingKind,
} from './constants';

/** 布局中相邻内容之间的非负物理间距 */
export const LayoutGapSchema = NonNegativeNumberSchema.describe('Non-negative physical gap in user units.');

/** 统一或分别指定行列间距；默认值由消费方决定 */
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

/** 校验单轴的内容、固定或填充尺寸策略，并检查最小值不超过最大值 */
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

/** 校验双轴尺寸策略；未配置的轴按内容决定分配尺寸 */
export const LayoutSizeSchema = strictObject({
  x: LayoutAxisSizeSchema.default({ kind: LayoutAxisSizeKind.Content }).describe('Horizontal allocation size policy.'),
  y: LayoutAxisSizeSchema.default({ kind: LayoutAxisSizeKind.Content }).describe('Vertical allocation size policy.'),
})
  .default({ x: { kind: LayoutAxisSizeKind.Content }, y: { kind: LayoutAxisSizeKind.Content } })
  .describe('Physical x and y allocation size policies.');

/** 校验视觉溢出保持可见或裁切到容器分配区域的策略 */
export const LayoutOverflowSchema = zodEnum(LayoutOverflow).describe(
  'Whether visual overflow remains visible or is clipped to the container allocation.',
);

/** 校验容器分配尺寸、内边距与视觉溢出策略 */
export const LayoutContainerBoxSchema = strictObject({
  size: LayoutSizeSchema.describe('Container allocation size including padding.'),
  padding: BoxSpacingValueSchema.default(0).describe('Insets from allocation box to content box.'),
  overflow: LayoutOverflowSchema.default(LayoutOverflow.Visible).describe('Container visual overflow policy.'),
}).describe('Shared Box contract for Layout containers.');

/** 校验子项的边缘、居中、拉伸或基线对齐方式 */
export const LayoutAlignmentSchema = zodEnum(LayoutAlignment).describe(
  'Item alignment including optional baseline-aware variants.',
);

/** 校验不使用基线的起点、居中、终点或拉伸对齐方式 */
export const LayoutEdgeAlignmentSchema = zodEnum([
  LayoutAlignment.Start,
  LayoutAlignment.Center,
  LayoutAlignment.End,
  LayoutAlignment.Stretch,
]).describe('Edge alignment without baseline variants.');

/** 校验沿物理轴分配正负剩余空间的方式 */
export const LayoutDistributionSchema = zodEnum(LayoutDistribution).describe(
  'Distribution of positive or negative free space along one physical axis.',
);

/** 校验布局子项的容器类型、局部标识、绘图内容与外边距 */
export const LayoutItemBaseSchema = strictObject({
  kind: zodEnum(LayoutItemKind).describe('Discriminator selecting the owning Layout container.'),
  key: NonBlankStringSchema.optional().describe('Optional container-local stable authored item identity.'),
  child: ChildSchema.describe('JSON-safe Core child laid out by the container.'),
  margin: BoxSpacingValueSchema.default(0).describe('Item margin outside the parent allocation slot.'),
}).describe('Shared JSON-safe child item contract for Layouts.');

const LayoutArtifactAxisOverflowSchema = strictObject({
  x: boolean().describe('Whether the translated bounds extend outside the assigned slot on the x axis.'),
  y: boolean().describe('Whether the translated bounds extend outside the assigned slot on the y axis.'),
});

const LayoutArtifactTranslationSchema = strictObject({
  x: number().describe('Finite container-local horizontal translation applied to the child.'),
  y: number().describe('Finite container-local vertical translation applied to the child.'),
});

/** 校验容器局部坐标中的有限矩形，宽高必须非负 */
export const LayoutArtifactRectSchema = strictObject({
  x: number().describe('Finite container-local horizontal origin.'),
  y: number().describe('Finite container-local vertical origin.'),
  width: NonNegativeNumberSchema.describe('Finite non-negative rectangle width.'),
  height: NonNegativeNumberSchema.describe('Finite non-negative rectangle height.'),
}).describe('Finite rectangle in the current layout container allocation coordinate.');

const LayoutSpacingArtifactBaseSchema = strictObject({
  kind: zodEnum(LayoutSpacingKind).describe('Spacing semantic discriminator.'),
  axis: zodEnum(LayoutAlignmentGuideDimension).describe('Physical main axis of the spacing segment.'),
  bounds: LayoutArtifactRectSchema.describe('Spacing segment in container allocation coordinates.'),
});

/** 校验已求解的固定间距或分配所得的自由空间段 */
export const LayoutSpacingArtifactSchema = LayoutSpacingArtifactBaseSchema.superRefine((spacing, context) => {
  const mainLength = spacing.axis === LayoutAlignmentGuideDimension.X ? spacing.bounds.width : spacing.bounds.height;
  if (mainLength <= 0) {
    context.addIssue({
      code: 'custom',
      path: ['bounds', spacing.axis === LayoutAlignmentGuideDimension.X ? 'width' : 'height'],
      message: 'Spacing main-axis length must be positive.',
    });
  }
}).describe('Resolved fixed gap or distributed free-space segment.');

/** 校验子项分配边界和视觉边界相对槽位的双轴溢出结果 */
export const LayoutArtifactOverflowSchema = strictObject({
  allocation: LayoutArtifactAxisOverflowSchema.describe(
    'Axis overflow of translated allocation bounds relative to the assigned slot.',
  ),
  visual: LayoutArtifactAxisOverflowSchema.describe(
    'Axis overflow of translated visual bounds relative to the assigned slot.',
  ),
  clipped: boolean().describe('Whether container clipping removes any part of the visual bounds.'),
}).describe('Observable allocation, visual, and clipping overflow state for one layout item.');

/** 校验实际采用的对齐引导名称、容器局部位置与回退标记 */
export const LayoutArtifactAlignmentGuideSchema = strictObject({
  name: NonBlankStringSchema.describe('Alignment guide name selected for this item placement.'),
  position: number().describe('Finite translated guide position in container allocation coordinates.'),
  fallback: boolean().describe('Whether the selected position falls back to an allocation edge.'),
}).describe('Alignment guide actually used to place one layout item.');

/** 校验布局子项的身份、作者顺序、槽位、放置与边界观测结果 */
export const LayoutArtifactItemBaseSchema = strictObject({
  key: NonBlankStringSchema.describe('Container-local effective item identity.'),
  sourceIndex: NonNegativeIntegerSchema.describe('Zero-based authored item order.'),
  marginBounds: LayoutArtifactRectSchema.describe('Assigned slot expanded by resolved item margins.'),
  slotBounds: LayoutArtifactRectSchema.describe('Final parent-assigned child slot without margins.'),
  allocationBounds: LayoutArtifactRectSchema.describe('Translated real child allocation bounds.'),
  visualBounds: LayoutArtifactRectSchema.describe('Translated conservative child visual bounds.'),
  visibleBounds: LayoutArtifactRectSchema.nullable().describe(
    'Visual bounds remaining visible under the container overflow policy, or null when none remain.',
  ),
  translation: LayoutArtifactTranslationSchema.describe('Final translation applied before replay.'),
  overflow: LayoutArtifactOverflowSchema.describe('Observable overflow relative to the slot and container clip.'),
  alignmentGuide: LayoutArtifactAlignmentGuideSchema.optional().describe(
    'Baseline guide or edge fallback used by the item alignment.',
  ),
}).describe('Shared observable placement result for one authored layout item.');

/** 校验布局容器的分配区域、内容区域与聚合视觉边界 */
export const LayoutArtifactContainerSchema = strictObject({
  allocationBounds: LayoutArtifactRectSchema.describe('Resolved container allocation rectangle.'),
  contentBounds: LayoutArtifactRectSchema.describe('Container content rectangle after padding.'),
  visualBounds: LayoutArtifactRectSchema.describe('Union of translated item visual bounds.'),
  visibleBounds: LayoutArtifactRectSchema.nullable().describe(
    'Container-visible visual union, or null when no positive visible area exists.',
  ),
}).describe('Shared observable geometry for one resolved layout container.');

/** 校验容器直属子项的显式 key 唯一性 */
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

/** 校验 artifact 子项的 sourceIndex 连续性与 key 唯一性，返回有效 key 集合 */
export const refineLayoutArtifactItemIdentities = (
  items: ReadonlyArray<{ key: string; sourceIndex: number }>,
  context: RefinementCtx,
): Set<string> => {
  const keys = new Set<string>();
  items.forEach((item, index) => {
    if (item.sourceIndex !== index) {
      context.addIssue({
        code: 'custom',
        path: ['items', index, 'sourceIndex'],
        message: 'sourceIndex must be contiguous.',
      });
    }

    if (keys.has(item.key)) {
      context.addIssue({
        code: 'custom',
        path: ['items', index, 'key'],
        message: `Duplicate item key '${item.key}'.`,
      });
    }

    keys.add(item.key);
  });
  return keys;
};
