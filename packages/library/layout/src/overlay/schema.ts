import { CompositeBaseSchema } from '@retikz/core';
import type { IRChild } from '@retikz/core';
import { NonNegativeNumberSchema, NormalizedFractionSchema } from '@retikz/foundation';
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
  LayoutEdgeAlignmentSchema,
  LayoutItemBaseSchema,
  LayoutItemKind,
  refineUniqueLayoutItemKeys,
} from '../_layout';

/** Overlay item 的 placement 模式 */
export const OverlayPlacementKind = {
  Aligned: 'aligned',
  Positioned: 'positioned',
} as const;

/** Overlay placement 判别值 */
export type OverlayPlacementKind = ValueOf<typeof OverlayPlacementKind>;

/** Overlay item 是否参与 container intrinsic size */
export const LayoutSizeParticipation = {
  Include: 'include',
  Exclude: 'exclude',
} as const;

/** Overlay 结构尺寸参与策略值 */
export type LayoutSizeParticipation = ValueOf<typeof LayoutSizeParticipation>;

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

const OverlayAlignedArtifactItemSchema = LayoutArtifactItemBaseSchema.extend({
  placement: literal(OverlayPlacementKind.Aligned).describe('Authored aligned placement mode.'),
}).describe('Aligned OverlayLayout item placement artifact.');

const OverlayPositionedArtifactItemSchema = LayoutArtifactItemBaseSchema.extend({
  placement: literal(OverlayPlacementKind.Positioned).describe('Authored positioned placement mode.'),
  position: OverlayResolvedPositionSchema.describe('Resolved positioned target and slot anchor.'),
}).describe('Positioned OverlayLayout item placement artifact.');

const OverlayLayoutArtifactItemSchema = discriminatedUnion('placement', [
  OverlayAlignedArtifactItemSchema,
  OverlayPositionedArtifactItemSchema,
]).describe('OverlayLayout item placement artifact.');

/** 校验 Overlay 编译产物中的容器与子项布局观测结果 */
export const OverlayLayoutArtifactSchema = strictObject({
  kind: literal(LayoutItemKind.Overlay).describe('Discriminator for an OverlayLayout artifact payload.'),
  container: LayoutArtifactContainerSchema.describe('Resolved container geometry.'),
  items: array(OverlayLayoutArtifactItemSchema).describe('Items in authored source order.'),
}).describe('Canonical JSON-safe OverlayLayout compile artifact payload.');

type DistributiveItemIR<TInput> = TInput extends unknown ? Omit<TInput, 'child'> & { child: IRChild } : never;

/** Overlay placement 的 canonical JSON IR */
export type IROverlayPlacement = ZodInput<typeof OverlayPlacementSchema>;

/** OverlayLayout item 的 canonical JSON IR */
export type IROverlayLayoutItem = DistributiveItemIR<ZodInput<typeof OverlayLayoutItemSchema>>;

/** OverlayLayout 的 canonical JSON IR */
export type IROverlayLayout = Omit<ZodInput<typeof OverlayLayoutSchema>, 'children'> & {
  /** 作者声明的直属子项，省略时按空列表处理
   * @default []
   */
  children?: Array<IROverlayLayoutItem>;
};

/** OverlayLayout 的 JSON-safe compile artifact payload */
export type OverlayLayoutArtifact = ZodInfer<typeof OverlayLayoutArtifactSchema>;
