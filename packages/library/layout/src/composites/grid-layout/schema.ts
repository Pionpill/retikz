import { CompositeBaseSchema } from '@retikz/core';
import {
  NonBlankStringSchema,
  NonNegativeIntegerSchema,
  NonNegativeNumberSchema,
  PositiveIntegerSchema,
  PositiveNumberSchema,
} from '@retikz/foundation';
import type { infer as ZodInfer, RefinementCtx } from 'zod';
import { array, boolean, discriminatedUnion, enum as zodEnum, literal, number, strictObject, union } from 'zod';

import { LAYOUT_NAMESPACE } from '../../shared';
import {
  LayoutAlignment,
  LayoutAlignmentSchema,
  LayoutArtifactContainerSchema,
  LayoutArtifactItemBaseSchema,
  LayoutContainerBoxSchema,
  LayoutDistribution,
  LayoutDistributionSchema,
  LayoutEdgeAlignmentSchema,
  LayoutItemBaseSchema,
  LayoutItemKind,
  LayoutSpacingArtifactSchema,
} from '../shared';
import { GRID_LAYOUT_MAX_TRACKS_PER_AXIS, GridAutoFlow, GridOverlap, LayoutTrackSourceKind } from './constants';

const GridFixedTrackBreadthSchema = strictObject({
  kind: literal('fixed').describe('Discriminator for a fixed grid track breadth.'),
  value: NonNegativeNumberSchema.describe('Finite authored fixed track breadth.'),
}).describe('Fixed GridLayout track breadth.');

const GridContentTrackBreadthSchema = strictObject({
  kind: literal('content').describe('Discriminator for an intrinsic grid track breadth.'),
  mode: zodEnum(['minimum', 'natural']).describe('Intrinsic contribution profile used by this breadth.'),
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
  forwardGuides: array(NonBlankStringSchema)
    .optional()
    .describe('Child alignment guides to publish at final placement as <item key>/<guide name>.'),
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
  columnGap: NonNegativeNumberSchema.default(0).describe('Physical horizontal gap between column tracks.'),
  rowGap: NonNegativeNumberSchema.default(0).describe('Physical vertical gap between row tracks.'),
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
  const seen = new Set<string>();
  layout.children.forEach((item, index) => {
    if (item.key !== undefined && seen.has(item.key)) {
      context.addIssue({
        code: 'custom',
        path: ['children', index, 'key'],
        message: `Duplicate GridLayout item key '${item.key}'.`,
      });
    }

    if (item.key !== undefined) seen.add(item.key);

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

/** 校验已求解轨道的连续索引、容器局部起点与尺寸 */
export const LayoutTrackArtifactSchema = strictObject({
  index: NonNegativeIntegerSchema.describe('Contiguous zero-based resolved track index.'),
  start: number().describe('Finite physical track start in container allocation coordinates.'),
  size: NonNegativeNumberSchema.describe('Finite non-negative resolved track size.'),
  sourceKind: zodEnum(LayoutTrackSourceKind).describe('Authored or implicit outer sizing source for the track.'),
  implicit: boolean().describe('Whether the track was materialized beyond the authored explicit track list.'),
}).describe('Resolved GridLayout track geometry and source classification.');

const GridLayoutArtifactItemSchema = LayoutArtifactItemBaseSchema.extend({
  column: NonNegativeIntegerSchema.describe('Resolved zero-based column start.'),
  row: NonNegativeIntegerSchema.describe('Resolved zero-based row start.'),
  columnSpan: PositiveIntegerSchema.describe('Positive resolved column span.'),
  rowSpan: PositiveIntegerSchema.describe('Positive resolved row span.'),
}).describe('GridLayout item placement artifact.');

const GridLayoutArtifactBaseSchema = strictObject({
  kind: literal(LayoutItemKind.Grid).describe('Discriminator for a GridLayout artifact payload.'),
  container: LayoutArtifactContainerSchema.describe('Resolved container geometry.'),
  items: array(GridLayoutArtifactItemSchema).describe('Items in authored source order.'),
  columns: array(LayoutTrackArtifactSchema).describe('Resolved columns in physical start order.'),
  rows: array(LayoutTrackArtifactSchema).describe('Resolved rows in physical start order.'),
  spacing: array(LayoutSpacingArtifactSchema).describe('Resolved fixed gaps and distributed free-space segments.'),
});

/** 校验 Grid artifact 的 authored identity、track 序列与 item spans */
const refineGridLayoutArtifact = (artifact: ZodInfer<typeof GridLayoutArtifactBaseSchema>, context: RefinementCtx) => {
  const keys = new Set<string>();
  artifact.items.forEach((item, index) => {
    if (item.sourceIndex !== index) {
      context.addIssue({
        code: 'custom',
        path: ['items', index, 'sourceIndex'],
        message: 'sourceIndex must be contiguous.',
      });
    }

    if (keys.has(item.key)) {
      context.addIssue({ code: 'custom', path: ['items', index, 'key'], message: `Duplicate item key '${item.key}'.` });
    }

    keys.add(item.key);
    if (item.column + item.columnSpan > artifact.columns.length) {
      context.addIssue({
        code: 'custom',
        path: ['items', index, 'columnSpan'],
        message: 'Column span exceeds resolved columns.',
      });
    }

    if (item.row + item.rowSpan > artifact.rows.length) {
      context.addIssue({
        code: 'custom',
        path: ['items', index, 'rowSpan'],
        message: 'Row span exceeds resolved rows.',
      });
    }
  });

  const refineTracks = (tracks: typeof artifact.columns, path: 'columns' | 'rows') => {
    tracks.forEach((track, index) => {
      if (track.index !== index) {
        context.addIssue({ code: 'custom', path: [path, index, 'index'], message: 'Track index must be contiguous.' });
      }

      if (index > 0 && track.start < tracks[index - 1].start) {
        context.addIssue({
          code: 'custom',
          path: [path, index, 'start'],
          message: 'Tracks must be in physical start order.',
        });
      }
    });
  };

  refineTracks(artifact.columns, 'columns');
  refineTracks(artifact.rows, 'rows');
};

/** 校验 Grid 编译产物中的轨道、子项与布局观测结果 */
export const GridLayoutArtifactSchema = GridLayoutArtifactBaseSchema.superRefine(refineGridLayoutArtifact).describe(
  'Canonical JSON-safe GridLayout compile artifact payload.',
);
