import { CompositeBaseSchema } from '@retikz/core';
import { NonBlankStringSchema, NonNegativeNumberSchema, NormalizedFractionSchema } from '@retikz/foundation';
import { DEFAULT_EPSILON } from '@retikz/math';
import type { infer as ZodInfer, RefinementCtx } from 'zod';
import { array, discriminatedUnion, enum as zodEnum, literal, number, strictObject, union } from 'zod';

import {
  LAYOUT_NAMESPACE,
  LayoutAlignment,
  LayoutAlignmentSchema,
  LayoutArtifactContainerSchema,
  LayoutArtifactItemBaseSchema,
  LayoutContainerBoxSchema,
  LayoutEdgeAlignmentSchema,
  LayoutItemBaseSchema,
  LayoutItemKind,
  refineLayoutArtifactItemIdentities,
  refineUniqueLayoutItemKeys,
} from '../shared';
import { LayoutSizeParticipation, OverlayPlacementKind } from './constants';

const OverlayAtPointSchema = strictObject({
  x: number().describe('Finite horizontal position relative to the content-box start.'),
  y: number().describe('Finite vertical position relative to the content-box start.'),
});

const OverlayAnchorPointSchema = strictObject({
  x: NormalizedFractionSchema.default(0.5).describe('Normalized horizontal slot anchor.'),
  y: NormalizedFractionSchema.default(0.5).describe('Normalized vertical slot anchor.'),
});

const OverlayOffsetPointSchema = strictObject({
  x: number().default(0).describe('Finite horizontal post-placement offset.'),
  y: number().default(0).describe('Finite vertical post-placement offset.'),
});

const OverlayAlignedPlacementSchema = strictObject({
  kind: literal(OverlayPlacementKind.Aligned).describe('Discriminator for content-box alignment.'),
}).describe('Aligned OverlayLayout placement.');

const OverlayPositionedPlacementSchema = strictObject({
  kind: literal(OverlayPlacementKind.Positioned).describe('Discriminator for local point positioning.'),
  at: OverlayAtPointSchema.describe('Finite local point relative to the content-box start.'),
  anchor: OverlayAnchorPointSchema.default({ x: 0.5, y: 0.5 }).describe('Normalized child slot anchor.'),
  width: NonNegativeNumberSchema.optional().describe('Optional exact child slot width.'),
  height: NonNegativeNumberSchema.optional().describe('Optional exact child slot height.'),
}).describe('Positioned OverlayLayout placement.');

/** 校验叠放子项的对齐或定位模式；缺省采用对齐模式 */
export const OverlayPlacementSchema = discriminatedUnion('kind', [
  OverlayAlignedPlacementSchema,
  OverlayPositionedPlacementSchema,
])
  .default({ kind: OverlayPlacementKind.Aligned })
  .describe('Closed OverlayLayout placement union.');

const OverlayLayoutItemCommonSchema = LayoutItemBaseSchema.extend({
  kind: literal(LayoutItemKind.Overlay).describe('Discriminator for an item owned by OverlayLayout.'),
  offset: OverlayOffsetPointSchema.default({ x: 0, y: 0 }).describe('Finite post-placement translation.'),
  justifySelf: LayoutEdgeAlignmentSchema.optional().describe('Optional horizontal alignment override.'),
  sizeParticipation: zodEnum(LayoutSizeParticipation)
    .default(LayoutSizeParticipation.Include)
    .describe('Whether the item contributes to intrinsic container size.'),
  zIndex: number().int().default(0).describe('Integer paint-order layer for the item scope.'),
});

const OverlayAlignedLayoutItemSchema = OverlayLayoutItemCommonSchema.extend({
  placement: OverlayAlignedPlacementSchema.default({ kind: OverlayPlacementKind.Aligned }).describe(
    'Aligned item placement.',
  ),
  alignSelf: LayoutAlignmentSchema.optional().describe('Optional vertical alignment override.'),
}).describe('Sparse JSON-safe aligned item owned by OverlayLayout.');

const OverlayPositionedLayoutItemSchema = OverlayLayoutItemCommonSchema.extend({
  placement: OverlayPositionedPlacementSchema.describe('Positioned item placement.'),
  alignSelf: LayoutEdgeAlignmentSchema.optional().describe(
    'Optional vertical edge alignment override; baseline is unavailable for positioned items.',
  ),
}).describe('Sparse JSON-safe positioned item owned by OverlayLayout.');

/** 校验 Overlay 子项的放置方式、偏移与尺寸参与策略 */
export const OverlayLayoutItemSchema = union([
  OverlayAlignedLayoutItemSchema,
  OverlayPositionedLayoutItemSchema,
]).describe('Sparse JSON-safe item owned by OverlayLayout.');

const OverlayLayoutBaseSchema = CompositeBaseSchema.extend({
  ...LayoutContainerBoxSchema.shape,
  namespace: literal(LAYOUT_NAMESPACE).describe('Composite namespace for Layout capabilities.'),
  type: literal('overlayLayout').describe('Composite type for deterministic overlay layout.'),
  justifyItems: LayoutEdgeAlignmentSchema.default(LayoutAlignment.Center).describe(
    'Default horizontal alignment inherited by aligned and positioned items.',
  ),
  alignItems: LayoutAlignmentSchema.default(LayoutAlignment.Center).describe(
    'Default vertical alignment inherited by aligned and positioned items.',
  ),
  children: array(OverlayLayoutItemSchema).default([]).describe('Authored overlay items in stable identity order.'),
});

type InputOverlayLayoutRefinement = ZodInfer<typeof OverlayLayoutBaseSchema>;

/** 校验 Overlay item identity 与 effective baseline 语义 */
const refineOverlayLayout = (layout: InputOverlayLayoutRefinement, context: RefinementCtx): void => {
  refineUniqueLayoutItemKeys(layout.children, context, 'OverlayLayout');
  layout.children.forEach((item, index) => {
    const alignment = item.alignSelf ?? layout.alignItems;
    const isBaseline = alignment === LayoutAlignment.FirstBaseline || alignment === LayoutAlignment.LastBaseline;
    if (item.placement.kind === OverlayPlacementKind.Positioned && isBaseline) {
      context.addIssue({
        code: 'custom',
        path: ['children', index, 'alignSelf'],
        message: 'Positioned OverlayLayout items require an explicit edge alignment when baseline would be effective.',
      });
    }

    if (item.placement.kind !== OverlayPlacementKind.Positioned && isBaseline && item.offset.y !== 0) {
      context.addIssue({
        code: 'custom',
        path: ['children', index, 'offset', 'y'],
        message: 'Baseline-aligned OverlayLayout items require zero vertical offset.',
      });
    }
  });
};

/** 校验 Overlay 容器输入及叠放相关的跨字段约束 */
export const OverlayLayoutSchema = OverlayLayoutBaseSchema.superRefine(refineOverlayLayout).describe(
  'Sparse JSON-safe Layout OverlayLayout composite.',
);

const OverlayResolvedPointSchema = strictObject({
  x: number().describe('Finite container-local horizontal coordinate.'),
  y: number().describe('Finite container-local vertical coordinate.'),
});

const OverlayResolvedPositionSchema = strictObject({
  target: OverlayResolvedPointSchema.describe('Resolved positioned target in container allocation coordinates.'),
  slotAnchor: OverlayResolvedPointSchema.describe('Resolved slot anchor in container allocation coordinates.'),
});

const OverlayLayoutArtifactItemCommonSchema = LayoutArtifactItemBaseSchema.extend({
  sizeParticipation: zodEnum(LayoutSizeParticipation).describe('Authored structural size participation mode.'),
  zIndex: number().int().describe('Finite integer item stacking layer.'),
});

const OverlayAlignedArtifactItemSchema = OverlayLayoutArtifactItemCommonSchema.extend({
  placement: literal(OverlayPlacementKind.Aligned).describe('Authored aligned placement mode.'),
}).describe('Aligned OverlayLayout item placement artifact.');

const OverlayPositionedArtifactItemSchema = OverlayLayoutArtifactItemCommonSchema.extend({
  placement: literal(OverlayPlacementKind.Positioned).describe('Authored positioned placement mode.'),
  position: OverlayResolvedPositionSchema.describe('Resolved positioned target and slot anchor.'),
}).describe('Positioned OverlayLayout item placement artifact.');

const OverlayLayoutArtifactItemSchema = discriminatedUnion('placement', [
  OverlayAlignedArtifactItemSchema,
  OverlayPositionedArtifactItemSchema,
]).describe('OverlayLayout item placement artifact.');

const OverlayLayoutArtifactBaseSchema = strictObject({
  kind: literal(LayoutItemKind.Overlay).describe('Discriminator for an OverlayLayout artifact payload.'),
  container: LayoutArtifactContainerSchema.describe('Resolved container geometry.'),
  items: array(OverlayLayoutArtifactItemSchema).describe('Items in authored source order.'),
  paintOrder: array(NonBlankStringSchema).describe('All item keys in stable resolved paint order.'),
});

/** 校验 Overlay artifact 的 authored identity 与完整 paint order */
const refineOverlayLayoutArtifact = (
  artifact: ZodInfer<typeof OverlayLayoutArtifactBaseSchema>,
  context: RefinementCtx,
) => {
  refineLayoutArtifactItemIdentities(artifact.items, context);
  artifact.items.forEach((item, index) => {
    if (
      item.placement === OverlayPlacementKind.Positioned &&
      (Math.abs(item.position.target.x - item.position.slotAnchor.x) > DEFAULT_EPSILON ||
        Math.abs(item.position.target.y - item.position.slotAnchor.y) > DEFAULT_EPSILON)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['items', index, 'position', 'slotAnchor'],
        message: 'Resolved slot anchor must coincide with the positioned target.',
      });
    }
  });

  const expected = [...artifact.items]
    .sort((first, second) => first.zIndex - second.zIndex || first.sourceIndex - second.sourceIndex)
    .map(item => item.key);
  if (
    artifact.paintOrder.length !== expected.length ||
    artifact.paintOrder.some((key, index) => key !== expected[index])
  ) {
    context.addIssue({
      code: 'custom',
      path: ['paintOrder'],
      message: 'paintOrder must be the exact stable item permutation.',
    });
  }
};

/** 校验 Overlay 编译产物中子项、绘制顺序与布局观测结果的一致性 */
export const OverlayLayoutArtifactSchema = OverlayLayoutArtifactBaseSchema.superRefine(
  refineOverlayLayoutArtifact,
).describe('Canonical JSON-safe OverlayLayout compile artifact payload.');
