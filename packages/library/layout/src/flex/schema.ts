import { CompositeBaseSchema, LayoutAlignmentGuideDimension } from '@retikz/core';
import { NonBlankStringSchema, NonNegativeIntegerSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, enum as zodEnum, literal, number, strictObject, union } from 'zod';
import type { infer as ZodInfer, RefinementCtx, input as ZodInput } from 'zod';

import {
  LAYOUT_NAMESPACE,
  LayoutAlignment,
  LayoutAlignmentSchema,
  LayoutArtifactContainerSchema,
  LayoutArtifactItemBaseSchema,
  LayoutContainerBoxSchema,
  LayoutDistribution,
  LayoutDistributionSchema,
  LayoutItemBaseSchema,
  LayoutItemKind,
  LayoutRowColumnGapSchema,
  LayoutSpacingArtifactSchema,
  refineUniqueLayoutItemKeys,
} from '../_layout';

/** FlexLayout 的主轴方向 */
export const FlexLayoutDirection = {
  Row: 'row',
  RowReverse: 'row-reverse',
  Column: 'column',
  ColumnReverse: 'column-reverse',
} as const;

/** FlexLayout 的换行策略 */
export const FlexLayoutWrap = {
  NoWrap: 'nowrap',
  Wrap: 'wrap',
  WrapReverse: 'wrap-reverse',
} as const;

/** FlexLayout 主轴方向取值 */
export type FlexLayoutDirection = ValueOf<typeof FlexLayoutDirection>;

/** FlexLayout 换行策略取值 */
export type FlexLayoutWrap = ValueOf<typeof FlexLayoutWrap>;

/** 校验 Flex 主轴的剩余空间分配方式，不包含拉伸轨道模式 */
export const FlexMainDistributionSchema = zodEnum([
  LayoutDistribution.Start,
  LayoutDistribution.Center,
  LayoutDistribution.End,
  LayoutDistribution.SpaceBetween,
  LayoutDistribution.SpaceAround,
  LayoutDistribution.SpaceEvenly,
]).describe('Distribution of remaining main-axis space between flex items.');

/** 校验 Flex 子项的基础尺寸、伸缩权重、尺寸限制与交叉轴对齐 */
export const FlexLayoutItemSchema = LayoutItemBaseSchema.extend({
  kind: literal(LayoutItemKind.Flex).describe('Discriminator for a FlexLayout item.'),
  basis: union([literal('content'), NonNegativeNumberSchema])
    .default('content')
    .describe('Natural content contribution or authored main-axis base slot.'),
  grow: NonNegativeNumberSchema.default(0).describe('Non-negative factor for receiving positive free space.'),
  shrink: NonNegativeNumberSchema.default(1).describe('Non-negative factor applied to the base slot for shrink.'),
  min: NonNegativeNumberSchema.optional().describe('Optional authored hard minimum main-axis slot.'),
  max: NonNegativeNumberSchema.optional().describe('Optional authored hard maximum main-axis slot.'),
  alignSelf: LayoutAlignmentSchema.optional().describe(
    'Optional cross-axis alignment overriding the container alignment.',
  ),
})
  .superRefine((item, context) => {
    if (item.min !== undefined && item.max !== undefined && item.min > item.max) {
      context.addIssue({
        code: 'custom',
        path: ['max'],
        message: 'max must be greater than or equal to min.',
      });
    }
  })
  .describe('Sparse JSON-safe item owned by FlexLayout.');

const FlexLayoutBaseSchema = CompositeBaseSchema.extend({
  namespace: literal(LAYOUT_NAMESPACE).describe('Composite namespace for Layout capabilities.'),
  type: literal('flexLayout').describe('Composite type for deterministic one-dimensional box layout.'),
  ...LayoutContainerBoxSchema.shape,
  direction: zodEnum(FlexLayoutDirection).default(FlexLayoutDirection.Row).describe('Physical main-axis direction.'),
  wrap: zodEnum(FlexLayoutWrap).default(FlexLayoutWrap.NoWrap).describe('Line wrapping and cross traversal policy.'),
  gap: LayoutRowColumnGapSchema.default(0).describe(
    'Physical gaps between items and lines; a number applies uniformly to both axes.',
  ),
  justifyContent: FlexMainDistributionSchema.default(LayoutDistribution.Start).describe(
    'Distribution of remaining main-axis space within each line.',
  ),
  alignItems: LayoutAlignmentSchema.default(LayoutAlignment.Stretch).describe(
    'Default cross-axis alignment for flex items.',
  ),
  alignContent: LayoutDistributionSchema.default(LayoutDistribution.Start).describe(
    'Distribution of remaining cross-axis space between wrapped lines.',
  ),
  children: array(FlexLayoutItemSchema).default([]).describe('Authored flex items in stable paint order.'),
});

type InputFlexLayoutRefinement = ZodInfer<typeof FlexLayoutBaseSchema>;

/** 校验 FlexLayout 跨字段方向、baseline 与本地 key 契约 */
const refineFlexLayout = (layout: InputFlexLayoutRefinement, context: RefinementCtx): void => {
  const isColumn =
    layout.direction === FlexLayoutDirection.Column || layout.direction === FlexLayoutDirection.ColumnReverse;
  const isBaseline = (value: LayoutAlignment | undefined): boolean =>
    value === LayoutAlignment.FirstBaseline || value === LayoutAlignment.LastBaseline;

  if (isColumn && isBaseline(layout.alignItems)) {
    context.addIssue({
      code: 'custom',
      path: ['alignItems'],
      message: 'Baseline alignment is unavailable when the FlexLayout cross axis is x.',
    });
  }

  refineUniqueLayoutItemKeys(layout.children, context, 'FlexLayout');
  layout.children.forEach((item, index) => {
    if (isColumn && isBaseline(item.alignSelf)) {
      context.addIssue({
        code: 'custom',
        path: ['children', index, 'alignSelf'],
        message: 'Baseline alignment is unavailable when the FlexLayout cross axis is x.',
      });
    }
  });
};

/** 校验 Flex 容器的稀疏输入及跨字段布局约束 */
export const FlexLayoutSchema = FlexLayoutBaseSchema.superRefine(refineFlexLayout).describe(
  'Sparse JSON-safe Layout FlexLayout composite.',
);

const FlexLayoutArtifactItemSchema = LayoutArtifactItemBaseSchema.extend({
  line: NonNegativeIntegerSchema.describe('Resolved physical flex line index containing the item.'),
}).describe('FlexLayout item placement artifact.');

const FlexLayoutLineArtifactSchema = strictObject({
  index: NonNegativeIntegerSchema.describe('Contiguous physical cross-axis line index.'),
  itemKeys: array(NonBlankStringSchema).describe('Item keys in this line layout traversal order.'),
  mainAxis: zodEnum(LayoutAlignmentGuideDimension).describe('Physical main axis used for line item distribution.'),
  mainStart: number().describe('Finite main-axis line start in container allocation coordinates.'),
  mainSize: NonNegativeNumberSchema.describe('Finite non-negative main-axis line size.'),
  crossStart: number().describe('Finite physical cross-axis line start.'),
  crossSize: NonNegativeNumberSchema.describe('Finite non-negative resolved line cross size.'),
}).describe('Resolved FlexLayout line artifact.');

/** 校验 Flex 编译产物中的容器、子项、行与间距观测结果 */
export const FlexLayoutArtifactSchema = strictObject({
  kind: literal(LayoutItemKind.Flex).describe('Discriminator for a FlexLayout artifact payload.'),
  container: LayoutArtifactContainerSchema.describe('Resolved container geometry.'),
  items: array(FlexLayoutArtifactItemSchema).describe('Items in authored source order.'),
  lines: array(FlexLayoutLineArtifactSchema).describe('Lines in final physical cross-axis order.'),
  spacing: array(LayoutSpacingArtifactSchema).describe('Resolved fixed gaps and distributed free-space segments.'),
}).describe('Canonical JSON-safe FlexLayout compile artifact payload.');

/** FlexLayout 主轴剩余空间分布取值 */
export type FlexMainDistribution = Exclude<LayoutDistribution, typeof LayoutDistribution.Stretch>;

/** 持久化的 FlexLayout item */
export type IRFlexLayoutItem = Omit<ZodInput<typeof FlexLayoutItemSchema>, 'child'> &
  Pick<ZodInfer<typeof FlexLayoutItemSchema>, 'child'>;

/** 持久化的 Layout FlexLayout composite */
export type IRFlexLayout = Omit<ZodInput<typeof FlexLayoutSchema>, 'children'> & {
  /** 作者声明的直属子项，省略时按空列表处理
   * @default []
   */
  children?: Array<IRFlexLayoutItem>;
};

/** FlexLayout 的 JSON-safe compile artifact payload */
export type FlexLayoutArtifact = ZodInfer<typeof FlexLayoutArtifactSchema>;
