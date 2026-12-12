import { CompositeBaseSchema, LayoutAlignmentGuideDimension } from '@retikz/core';
import { NonBlankStringSchema, NonNegativeIntegerSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, enum as zodEnum, literal, number, strictObject, union } from 'zod';
import type { infer as ZodInfer, RefinementCtx, input as ZodInput } from 'zod';

import {
  LAYOUT_NAMESPACE,
  LayoutAlignment,
  LayoutAlignmentWithBaseline,
  LayoutAlignmentWithBaselineSchema,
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

/** Flex 容器的主轴排布方向 */
export const FlexLayoutDirection = {
  /** 水平从左到右排列 */
  Row: 'row',
  /** 水平从右到左反向排列 */
  RowReverse: 'row-reverse',
  /** 垂直从上到下排列 */
  Column: 'column',
  /** 垂直从下到上反向排列 */
  ColumnReverse: 'column-reverse',
} as const;

/** Flex 容器子项超出主轴空间时的换行策略 */
export const FlexLayoutWrap = {
  /** 不换行，所有子项保持在同一行内 */
  NoWrap: 'nowrap',
  /** 空间不足时沿交叉轴正向折行 */
  Wrap: 'wrap',
  /** 空间不足时沿交叉轴反向折行 */
  WrapReverse: 'wrap-reverse',
} as const;

/** Flex 容器主轴方向取值 */
export type FlexLayoutDirection = ValueOf<typeof FlexLayoutDirection>;

/** Flex 容器换行策略取值 */
export type FlexLayoutWrap = ValueOf<typeof FlexLayoutWrap>;

/** 校验 Flex 主轴剩余空间分配方式的 Zod Schema，支持起止对齐、居中与三类均匀分布 */
export const FlexMainDistributionSchema = zodEnum([
  LayoutDistribution.Start,
  LayoutDistribution.Center,
  LayoutDistribution.End,
  LayoutDistribution.SpaceBetween,
  LayoutDistribution.SpaceAround,
  LayoutDistribution.SpaceEvenly,
]).describe('Distribution of remaining main-axis space between flex items.');

/** 校验 Flex 子项配置的 Zod Schema，涵盖主轴基准尺寸、伸缩权重、尺寸上下限与交叉轴独立对齐，并要求 `max` 不小于 `min` */
export const FlexLayoutItemSchema = LayoutItemBaseSchema.extend({
  kind: literal(LayoutItemKind.Flex).describe('Discriminator for a FlexLayout item.'),
  basis: union([literal('content'), NonNegativeNumberSchema])
    .default('content')
    .describe('Natural content contribution or authored main-axis base slot.'),
  grow: NonNegativeNumberSchema.default(0).describe('Non-negative factor for receiving positive free space.'),
  shrink: NonNegativeNumberSchema.default(1).describe('Non-negative factor applied to the base slot for shrink.'),
  min: NonNegativeNumberSchema.optional().describe('Optional authored hard minimum main-axis slot.'),
  max: NonNegativeNumberSchema.optional().describe('Optional authored hard maximum main-axis slot.'),
  alignSelf: LayoutAlignmentWithBaselineSchema.optional().describe(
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
  alignItems: LayoutAlignmentWithBaselineSchema.default(LayoutAlignment.Stretch).describe(
    'Default cross-axis alignment for flex items.',
  ),
  alignContent: LayoutDistributionSchema.default(LayoutDistribution.Start).describe(
    'Distribution of remaining cross-axis space between wrapped lines.',
  ),
  children: array(FlexLayoutItemSchema).default([]).describe('Authored flex items in stable paint order.'),
});

type InputFlexLayoutRefinement = ZodInfer<typeof FlexLayoutBaseSchema>;

/**
 * 校验 Flex 容器的跨字段语义约束，包括列方向禁止基线对齐以及同级子项键唯一性
 * @param layout 已通过基础字段校验的 Flex 布局配置
 * @param context Zod 细化校验上下文，用于上报跨字段校验问题
 */
const refineFlexLayout = (layout: InputFlexLayoutRefinement, context: RefinementCtx): void => {
  const isColumn =
    layout.direction === FlexLayoutDirection.Column || layout.direction === FlexLayoutDirection.ColumnReverse;
  const isBaseline = (value: LayoutAlignmentWithBaseline | undefined): boolean =>
    value === LayoutAlignmentWithBaseline.FirstBaseline || value === LayoutAlignmentWithBaseline.LastBaseline;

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

/** 校验 Flex 容器源 IR 配置的 Zod Schema，包含默认值补全与跨字段布局约束校验 */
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

/** 校验 Flex 布局编译产物的 Zod Schema，涵盖容器边界、子项定位、物理行信息及间距分布 */
export const FlexLayoutArtifactSchema = strictObject({
  kind: literal(LayoutItemKind.Flex).describe('Discriminator for a FlexLayout artifact payload.'),
  container: LayoutArtifactContainerSchema.describe('Resolved container geometry.'),
  items: array(FlexLayoutArtifactItemSchema).describe('Items in authored source order.'),
  lines: array(FlexLayoutLineArtifactSchema).describe('Lines in final physical cross-axis order.'),
  spacing: array(LayoutSpacingArtifactSchema).describe('Resolved fixed gaps and distributed free-space segments.'),
}).describe('Canonical JSON-safe FlexLayout compile artifact payload.');

/** Flex 容器主轴剩余空间分配方式取值 */
export type FlexMainDistribution = Exclude<LayoutDistribution, typeof LayoutDistribution.Stretch>;

/** Flex 布局子项的可序列化源 IR 类型 */
export type IRFlexLayoutItem = Omit<ZodInput<typeof FlexLayoutItemSchema>, 'child'> &
  Pick<ZodInfer<typeof FlexLayoutItemSchema>, 'child'>;

/** Flex 布局容器的可序列化源 IR 类型 */
export type IRFlexLayout = Omit<ZodInput<typeof FlexLayoutSchema>, 'children'> & {
  /**
   * 容器直属的 Flex 子项列表，按输入顺序决定绘制层级与分行次序
   * @default []
   */
  children?: Array<IRFlexLayoutItem>;
};

/** Flex 布局编译产出的可序列化布局几何数据 */
export type FlexLayoutArtifact = ZodInfer<typeof FlexLayoutArtifactSchema>;
