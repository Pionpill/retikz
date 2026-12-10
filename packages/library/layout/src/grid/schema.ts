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
  LayoutArtifactContainerSchema,
  LayoutArtifactItemBaseSchema,
  LayoutContainerBoxSchema,
  LayoutDistribution,
  LayoutDistributionSchema,
  LayoutEdgeAlignmentSchema,
  LayoutGapSchema,
  LayoutItemBaseSchema,
  LayoutItemKind,
  LayoutSpacingArtifactSchema,
  refineUniqueLayoutItemKeys,
} from '../_layout';

/** GridLayout 单轴最多解析的显式与隐式 track 数 */
export const GRID_LAYOUT_MAX_TRACKS_PER_AXIS = 10_000;

/** GridLayout 自动放置的流向 */
export const GridAutoFlow = {
  Row: 'row',
  Column: 'column',
} as const;

/** GridLayout 自动放置流向取值 */
export type GridAutoFlow = ValueOf<typeof GridAutoFlow>;

/** GridLayout 显式区域重叠策略 */
export const GridOverlap = {
  Reject: 'reject',
  Allow: 'allow',
} as const;

/** GridLayout fully explicit overlap 策略取值 */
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

/** 校验固定尺寸、内容尺寸或剩余空间份额三种轨道宽度 */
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

/** 校验单一轨道宽度或带最小、最大限制的轨道定义 */
export const GridTrackSchema = union([GridTrackBreadthSchema, GridMinmaxTrackSchema]).describe(
  'Canonical GridLayout track definition.',
);

/** 校验零基轨道起点与正整数跨度；省略起点时交由自动放置 */
export const GridPlacementSchema = strictObject({
  start: NonNegativeIntegerSchema.optional().describe('Optional zero-based explicit track start.'),
  span: PositiveIntegerSchema.max(GRID_LAYOUT_MAX_TRACKS_PER_AXIS)
    .default(1)
    .describe('Positive explicit or auto track span within the track guard.'),
}).describe('Canonical zero-based GridLayout axis placement.');

/** 校验 Grid 子项的行列位置与跨度，以及槽位内对齐方式 */
export const GridLayoutItemSchema = LayoutItemBaseSchema.extend({
  kind: literal(LayoutItemKind.Grid).describe('Discriminator for an item owned by GridLayout.'),
  column: GridPlacementSchema.optional().describe('Optional explicit column placement.'),
  row: GridPlacementSchema.optional().describe('Optional explicit row placement.'),
  justifySelf: LayoutEdgeAlignmentSchema.optional().describe('Optional horizontal alignment within the grid area.'),
  alignSelf: LayoutAlignmentSchema.optional().describe('Optional vertical alignment within the grid area.'),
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
  justifyItems: LayoutEdgeAlignmentSchema.default(LayoutAlignment.Stretch).describe(
    'Default horizontal item alignment.',
  ),
  alignItems: LayoutAlignmentSchema.default(LayoutAlignment.Stretch).describe('Default vertical item alignment.'),
  justifyContent: LayoutDistributionSchema.default(LayoutDistribution.Start).describe(
    'Horizontal distribution of the resolved column group.',
  ),
  alignContent: LayoutDistributionSchema.default(LayoutDistribution.Start).describe(
    'Vertical distribution of the resolved row group.',
  ),
  children: array(GridLayoutItemSchema).default([]).describe('Authored grid items in stable paint order.'),
});

type InputGridLayoutRefinement = ZodInfer<typeof GridLayoutBaseSchema>;

/** 校验 GridLayout 的本地 identity 与显式 placement guard */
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

/** 校验 Grid 容器输入及轨道、子项之间的跨字段约束 */
export const GridLayoutSchema = GridLayoutBaseSchema.superRefine(refineGridLayout).describe(
  'Sparse JSON-safe Layout GridLayout composite.',
);

/** 校验已求解轨道的容器局部起点与尺寸 */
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

/** 校验 Grid 编译产物中的轨道、子项与布局观测结果 */
export const GridLayoutArtifactSchema = strictObject({
  kind: literal(LayoutItemKind.Grid).describe('Discriminator for a GridLayout artifact payload.'),
  container: LayoutArtifactContainerSchema.describe('Resolved container geometry.'),
  items: array(GridLayoutArtifactItemSchema).describe('Items in authored source order.'),
  columns: array(LayoutTrackArtifactSchema).describe('Resolved columns in physical start order.'),
  rows: array(LayoutTrackArtifactSchema).describe('Resolved rows in physical start order.'),
  spacing: array(LayoutSpacingArtifactSchema).describe('Resolved fixed gaps and distributed free-space segments.'),
}).describe('Canonical JSON-safe GridLayout compile artifact payload.');

/** Grid track breadth 的 canonical JSON IR */
export type IRGridTrackBreadth = ZodInput<typeof GridTrackBreadthSchema>;

/** Grid track 的 canonical JSON IR */
export type IRGridTrack = ZodInput<typeof GridTrackSchema>;

/** Grid 单轴 placement 的 canonical JSON IR */
export type IRGridPlacement = ZodInput<typeof GridPlacementSchema>;

/** GridLayout item 的 canonical JSON IR */
export type IRGridLayoutItem = Omit<ZodInput<typeof GridLayoutItemSchema>, 'child'> &
  Pick<ZodInfer<typeof GridLayoutItemSchema>, 'child'>;

/** GridLayout 的 canonical JSON IR */
export type IRGridLayout = Omit<ZodInput<typeof GridLayoutSchema>, 'children'> & {
  /** 作者声明的直属子项，省略时按空列表处理
   * @default []
   */
  children?: Array<IRGridLayoutItem>;
};

/** GridLayout 的 JSON-safe compile artifact payload */
export type GridLayoutArtifact = ZodInfer<typeof GridLayoutArtifactSchema>;

/** GridLayout 的 resolved track artifact */
export type LayoutTrackArtifact = ZodInfer<typeof LayoutTrackArtifactSchema>;
