import { CompositeBaseSchema, LayoutIntrinsicMode } from '@retikz/core';
import {
  NonNegativeIntegerSchema,
  NonNegativeNumberSchema,
  PositiveIntegerSchema,
  PositiveNumberSchema,
} from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, discriminatedUnion, enum as zodEnum, literal, number, strictObject, union } from 'zod';
import type { infer as ZodInfer, RefinementCtx, input as ZodInput } from 'zod';

import {
  LAYOUT_NAMESPACE,
  LayoutAlignment,
  LayoutAlignmentSchema,
  LayoutAlignmentWithBaselineSchema,
  LayoutArtifactContainerSchema,
  LayoutArtifactItemBaseSchema,
  LayoutContainerBoxSchema,
  LayoutDistribution,
  LayoutDistributionSchema,
  LayoutGapSchema,
  LayoutItemBaseSchema,
  LayoutItemKind,
  LayoutSpacingArtifactSchema,
  refineUniqueLayoutItemKeys,
} from '../_layout';

/** 网格布局单个坐标轴允许解析的显式与隐式轨道总数上限 */
export const GRID_LAYOUT_MAX_TRACKS_PER_AXIS = 10_000;

/** 网格布局完全自动定位子项的填充方向 */
export const GridAutoFlow = {
  /** 优先按行从左到右填充，满行后换行 */
  Row: 'row',
  /** 优先按列从上到下填充，满列后换列 */
  Column: 'column',
} as const;

/** 网格布局自动放置方向的可选值 */
export type GridAutoFlow = ValueOf<typeof GridAutoFlow>;

/** 行列起点均显式指定的子项发生区域重叠时的处理策略 */
export const GridOverlap = {
  /** 禁止显式区域重叠，检测到冲突时报错 */
  Reject: 'reject',
  /** 允许显式定位的子项重叠在同一网格区域内 */
  Allow: 'allow',
} as const;

/** 网格布局显式区域重叠策略的可选值 */
export type GridOverlap = ValueOf<typeof GridOverlap>;

const GridFixedTrackBreadthSchema = strictObject({
  kind: literal('fixed').describe('Discriminator for a fixed grid track breadth.'),
  value: NonNegativeNumberSchema.describe('Finite authored fixed track breadth.'),
}).describe('Fixed GridLayout track breadth.');

const GridContentTrackBreadthSchema = strictObject({
  kind: literal('content').describe('Discriminator for an intrinsic grid track breadth.'),
  mode: zodEnum(LayoutIntrinsicMode).describe('Intrinsic contribution profile used by this breadth.'),
}).describe('Intrinsic GridLayout track breadth.');

const GridFractionTrackBreadthSchema = strictObject({
  kind: literal('fraction').describe('Discriminator for a fractional grid track breadth.'),
  factor: PositiveNumberSchema.describe('Finite positive share of remaining finite axis space.'),
}).describe('Fractional GridLayout track breadth.');

/** 校验单个网格轨道宽度定义，支持固定尺寸、按内容测量或按份额分配剩余空间三种模式 */
export const GridTrackBreadthSchema = discriminatedUnion('kind', [
  GridFixedTrackBreadthSchema,
  GridContentTrackBreadthSchema,
  GridFractionTrackBreadthSchema,
]).describe('Closed GridLayout track breadth union.');

const GridTrackMinimumSchema = discriminatedUnion('kind', [GridFixedTrackBreadthSchema, GridContentTrackBreadthSchema]);

const GridMinmaxTrackSchema = strictObject({
  kind: literal('minmax').describe('Discriminator for bounded GridLayout track sizing.'),
  min: GridTrackMinimumSchema.describe('Non-fraction lower breadth.'),
  max: GridTrackBreadthSchema.describe('Upper or fractional growth breadth.'),
})
  .superRefine((track, context) => {
    if (track.min.kind === 'fixed' && track.max.kind === 'fixed' && track.max.value < track.min.value) {
      context.addIssue({ code: 'custom', path: ['max', 'value'], message: 'Fixed max must be at least fixed min.' });
    }
  })
  .describe('Canonical minmax GridLayout track.');

/** 校验网格轨道定义，支持单一宽度模式或带上下限约束的 `minmax` 区间模式 */
export const GridTrackSchema = union([GridTrackBreadthSchema, GridMinmaxTrackSchema]).describe(
  'Canonical GridLayout track definition.',
);

/** 校验单轴网格放置配置，包含可选的零基起始轨道索引与正整数跨度；省略起点时由自动放置决定位置 */
export const GridPlacementSchema = strictObject({
  start: NonNegativeIntegerSchema.optional().describe('Optional zero-based explicit track start.'),
  span: PositiveIntegerSchema.max(GRID_LAYOUT_MAX_TRACKS_PER_AXIS)
    .default(1)
    .describe('Positive explicit or auto track span within the track guard.'),
}).describe('Canonical zero-based GridLayout axis placement.');

/** 校验网格布局子项的行列放置配置、槽位内对齐覆写及基础子项属性 */
export const GridLayoutItemSchema = LayoutItemBaseSchema.extend({
  kind: literal(LayoutItemKind.Grid).describe('Discriminator for an item owned by GridLayout.'),
  column: GridPlacementSchema.optional().describe('Optional explicit column placement.'),
  row: GridPlacementSchema.optional().describe('Optional explicit row placement.'),
  justifySelf: LayoutAlignmentSchema.optional().describe('Optional horizontal alignment within the grid area.'),
  alignSelf: LayoutAlignmentWithBaselineSchema.optional().describe('Optional vertical alignment within the grid area.'),
}).describe('Sparse JSON-safe item owned by GridLayout.');

const GridLayoutBaseSchema = CompositeBaseSchema.extend({
  ...LayoutContainerBoxSchema.shape,
  namespace: literal(LAYOUT_NAMESPACE).describe('Composite namespace for Layout capabilities.'),
  type: literal('gridLayout').describe('Composite type for deterministic two-dimensional track layout.'),
  columns: array(GridTrackSchema)
    .min(1)
    .max(GRID_LAYOUT_MAX_TRACKS_PER_AXIS)
    .describe('Explicit physical column tracks.'),
  rows: array(GridTrackSchema)
    .max(GRID_LAYOUT_MAX_TRACKS_PER_AXIS)
    .default([])
    .describe('Explicit physical row tracks.'),
  implicitColumn: GridTrackSchema.default({ kind: 'content', mode: 'natural' }).describe(
    'Track definition for implicit columns.',
  ),
  implicitRow: GridTrackSchema.default({ kind: 'content', mode: 'natural' }).describe(
    'Track definition for implicit rows.',
  ),
  autoFlow: zodEnum(GridAutoFlow).default(GridAutoFlow.Row).describe('Non-dense fully-auto placement flow.'),
  overlap: zodEnum(GridOverlap).default(GridOverlap.Reject).describe('Policy for fully explicit authored overlap.'),
  columnGap: LayoutGapSchema.default(0).describe('Physical horizontal gap between column tracks.'),
  rowGap: LayoutGapSchema.default(0).describe('Physical vertical gap between row tracks.'),
  justifyItems: LayoutAlignmentSchema.default(LayoutAlignment.Stretch).describe('Default horizontal item alignment.'),
  alignItems: LayoutAlignmentWithBaselineSchema.default(LayoutAlignment.Stretch).describe(
    'Default vertical item alignment.',
  ),
  justifyContent: LayoutDistributionSchema.default(LayoutDistribution.Start).describe(
    'Horizontal distribution of the resolved column group.',
  ),
  alignContent: LayoutDistributionSchema.default(LayoutDistribution.Start).describe(
    'Vertical distribution of the resolved row group.',
  ),
  children: array(GridLayoutItemSchema).default([]).describe('Authored grid items in stable paint order.'),
});

type InputGridLayoutRefinement = ZodInfer<typeof GridLayoutBaseSchema>;

/**
 * 校验网格容器子项标识唯一性，以及显式声明的行列起点与跨度之和是否超出单轴轨道上限
 * @param layout 已通过基础字段校验的网格容器输入
 * @param context Zod 附加校验上下文，用于上报跨字段错误
 */
const refineGridLayout = (layout: InputGridLayoutRefinement, context: RefinementCtx): void => {
  refineUniqueLayoutItemKeys(layout.children, context, 'GridLayout');
  layout.children.forEach((item, index) => {
    for (const axis of ['column', 'row'] as const) {
      const placement = item[axis];
      if (
        placement?.start !== undefined &&
        (placement.start >= GRID_LAYOUT_MAX_TRACKS_PER_AXIS ||
          placement.start > GRID_LAYOUT_MAX_TRACKS_PER_AXIS - placement.span)
      ) {
        context.addIssue({
          code: 'custom',
          path: ['children', index, axis, 'start'],
          message: `${axis} start and span exceed the GridLayout track guard.`,
        });
      }
    }
  });
};

/** 校验网格布局容器的完整输入配置，包括显式轨道、隐式轨道默认值、间距对齐与子项跨字段约束 */
export const GridLayoutSchema = GridLayoutBaseSchema.superRefine(refineGridLayout).describe(
  'Sparse JSON-safe Layout GridLayout composite.',
);

/** 校验网格编译产物中单条已求解轨道的起始坐标与最终尺寸 */
export const LayoutTrackArtifactSchema = strictObject({
  start: number().describe('Finite physical track start in container allocation coordinates.'),
  size: NonNegativeNumberSchema.describe('Finite non-negative resolved track size.'),
}).describe('Resolved GridLayout track geometry.');

const GridLayoutArtifactItemSchema = LayoutArtifactItemBaseSchema.extend({
  column: NonNegativeIntegerSchema.describe('Resolved zero-based column start.'),
  row: NonNegativeIntegerSchema.describe('Resolved zero-based row start.'),
  columnSpan: PositiveIntegerSchema.describe('Positive resolved column span.'),
  rowSpan: PositiveIntegerSchema.describe('Positive resolved row span.'),
}).describe('GridLayout item placement artifact.');

/** 校验网格布局编译产物的完整结构，包含容器边界、子项定位、行列轨道与间距片段 */
export const GridLayoutArtifactSchema = strictObject({
  kind: literal(LayoutItemKind.Grid).describe('Discriminator for a GridLayout artifact payload.'),
  container: LayoutArtifactContainerSchema.describe('Resolved container geometry.'),
  items: array(GridLayoutArtifactItemSchema).describe('Items in authored source order.'),
  columns: array(LayoutTrackArtifactSchema).describe('Resolved columns in physical start order.'),
  rows: array(LayoutTrackArtifactSchema).describe('Resolved rows in physical start order.'),
  spacing: array(LayoutSpacingArtifactSchema).describe('Resolved fixed gaps and distributed free-space segments.'),
}).describe('Canonical JSON-safe GridLayout compile artifact payload.');

/** 网格轨道宽度定义的输入类型 */
export type IRGridTrackBreadth = ZodInput<typeof GridTrackBreadthSchema>;

/** 网格轨道定义的输入类型 */
export type IRGridTrack = ZodInput<typeof GridTrackSchema>;

/** 网格单轴放置配置的输入类型 */
export type IRGridPlacement = ZodInput<typeof GridPlacementSchema>;

/** 网格布局子项的输入类型 */
export type IRGridLayoutItem = Omit<ZodInput<typeof GridLayoutItemSchema>, 'child'> &
  Pick<ZodInfer<typeof GridLayoutItemSchema>, 'child'>;

/** 网格布局容器的完整输入类型 */
export type IRGridLayout = Omit<ZodInput<typeof GridLayoutSchema>, 'children'> & {
  /**
   * 作者声明的直属网格子项，按绘制顺序排列
   * @default []
   */
  children?: Array<IRGridLayoutItem>;
};

/** 网格布局编译产物的数据结构，记录容器边界、子项网格位置、轨道几何与间距片段 */
export type GridLayoutArtifact = ZodInfer<typeof GridLayoutArtifactSchema>;

/** 网格布局编译产物中单条已求解轨道的几何信息 */
export type LayoutTrackArtifact = ZodInfer<typeof LayoutTrackArtifactSchema>;
