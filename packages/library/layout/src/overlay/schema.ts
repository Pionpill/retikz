import { CompositeBaseSchema } from '@retikz/core';
import type { IRChild } from '@retikz/core';
import { NonNegativeNumberSchema, NormalizedFractionSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, discriminatedUnion, enum as zodEnum, literal, number, strictObject, union } from 'zod';
import type { infer as ZodInfer, RefinementCtx, input as ZodInput } from 'zod';

import {
  LAYOUT_NAMESPACE,
  LayoutAlignment,
  LayoutAlignmentWithBaseline,
  LayoutAlignmentSchema,
  LayoutAlignmentWithBaselineSchema,
  LayoutArtifactContainerSchema,
  LayoutArtifactItemBaseSchema,
  LayoutContainerBoxSchema,
  LayoutItemBaseSchema,
  LayoutItemKind,
  refineUniqueLayoutItemKeys,
} from '../_layout';

/** 叠放布局子项的放置模式 */
export const OverlayPlacementKind = {
  /** 在容器内容区域内按水平与垂直对齐规则放置 */
  Aligned: 'aligned',
  /** 按相对内容区域起点的局部坐标与归一化锚点定位 */
  Positioned: 'positioned',
} as const;

/** 叠放布局子项放置模式的可选值 */
export type OverlayPlacementKind = ValueOf<typeof OverlayPlacementKind>;

/** 叠放子项是否参与容器固有尺寸计算 */
export const LayoutSizeParticipation = {
  /** 将子项计入容器的最小与自然内容尺寸 */
  Include: 'include',
  /** 仅叠放渲染该子项，不撑大容器固有尺寸 */
  Exclude: 'exclude',
} as const;

/** 叠放子项尺寸参与策略的可选值 */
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

/** 校验叠放子项的放置配置，支持对齐模式与坐标锚点定位模式，省略时默认采用对齐模式 */
export const OverlayPlacementSchema = discriminatedUnion('kind', [
  OverlayAlignedPlacementSchema,
  OverlayPositionedPlacementSchema,
])
  .default({ kind: OverlayPlacementKind.Aligned })
  .describe('Closed OverlayLayout placement union.');

const OverlayLayoutItemCommonSchema = LayoutItemBaseSchema.extend({
  kind: literal(LayoutItemKind.Overlay).describe('Discriminator for an item owned by OverlayLayout.'),
  offset: OverlayOffsetPointSchema.default({ x: 0, y: 0 }).describe('Finite post-placement translation.'),
  justifySelf: LayoutAlignmentSchema.optional().describe('Optional horizontal alignment override.'),
  sizeParticipation: zodEnum(LayoutSizeParticipation)
    .default(LayoutSizeParticipation.Include)
    .describe('Whether the item contributes to intrinsic container size.'),
  zIndex: number().int().default(0).describe('Integer paint-order layer for the item scope.'),
});

const OverlayAlignedLayoutItemSchema = OverlayLayoutItemCommonSchema.extend({
  placement: OverlayAlignedPlacementSchema.default({ kind: OverlayPlacementKind.Aligned }).describe(
    'Aligned item placement.',
  ),
  alignSelf: LayoutAlignmentWithBaselineSchema.optional().describe('Optional vertical alignment override.'),
}).describe('Sparse JSON-safe aligned item owned by OverlayLayout.');

const OverlayPositionedLayoutItemSchema = OverlayLayoutItemCommonSchema.extend({
  placement: OverlayPositionedPlacementSchema.describe('Positioned item placement.'),
  alignSelf: LayoutAlignmentSchema.optional().describe(
    'Optional vertical edge alignment override; baseline is unavailable for positioned items.',
  ),
}).describe('Sparse JSON-safe positioned item owned by OverlayLayout.');

/** 校验叠放布局子项的放置模式、对齐覆写、放置后偏移、尺寸参与策略与堆叠层级 */
export const OverlayLayoutItemSchema = union([
  OverlayAlignedLayoutItemSchema,
  OverlayPositionedLayoutItemSchema,
]).describe('Sparse JSON-safe item owned by OverlayLayout.');

const OverlayLayoutBaseSchema = CompositeBaseSchema.extend({
  ...LayoutContainerBoxSchema.shape,
  namespace: literal(LAYOUT_NAMESPACE).describe('Composite namespace for Layout capabilities.'),
  type: literal('overlayLayout').describe('Composite type for deterministic overlay layout.'),
  justifyItems: LayoutAlignmentSchema.default(LayoutAlignment.Center).describe(
    'Default horizontal alignment inherited by aligned and positioned items.',
  ),
  alignItems: LayoutAlignmentWithBaselineSchema.default(LayoutAlignment.Center).describe(
    'Default vertical alignment inherited by aligned and positioned items.',
  ),
  children: array(OverlayLayoutItemSchema).default([]).describe('Authored overlay items in stable identity order.'),
});

type InputOverlayLayoutRefinement = ZodInfer<typeof OverlayLayoutBaseSchema>;

/**
 * 校验叠放容器子项标识唯一性，以及基线对齐相关的跨字段约束
 * @description 坐标定位子项在生效垂直对齐为基线时必须显式指定非基线对齐；基线对齐的对齐模式子项垂直偏移必须为 0
 * @param layout 已通过基础字段校验的叠放容器输入
 * @param context Zod 附加校验上下文，用于上报跨字段错误
 */
const refineOverlayLayout = (layout: InputOverlayLayoutRefinement, context: RefinementCtx): void => {
  refineUniqueLayoutItemKeys(layout.children, context, 'OverlayLayout');
  layout.children.forEach((item, index) => {
    const alignment = item.alignSelf ?? layout.alignItems;
    const isBaseline =
      alignment === LayoutAlignmentWithBaseline.FirstBaseline || alignment === LayoutAlignmentWithBaseline.LastBaseline;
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

/** 校验叠放布局容器的完整输入配置，包括默认对齐策略、子项配置与基线跨字段约束 */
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

/** 校验叠放布局编译产物的完整结构，包含容器边界以及按作者顺序排列的子项定位信息 */
export const OverlayLayoutArtifactSchema = strictObject({
  kind: literal(LayoutItemKind.Overlay).describe('Discriminator for an OverlayLayout artifact payload.'),
  container: LayoutArtifactContainerSchema.describe('Resolved container geometry.'),
  items: array(OverlayLayoutArtifactItemSchema).describe('Items in authored source order.'),
}).describe('Canonical JSON-safe OverlayLayout compile artifact payload.');

type DistributiveItemIR<TInput> = TInput extends unknown ? Omit<TInput, 'child'> & { child: IRChild } : never;

/** 叠放子项放置配置的输入类型 */
export type IROverlayPlacement = ZodInput<typeof OverlayPlacementSchema>;

/** 叠放布局子项的输入类型 */
export type IROverlayLayoutItem = DistributiveItemIR<ZodInput<typeof OverlayLayoutItemSchema>>;

/** 叠放布局容器的完整输入类型 */
export type IROverlayLayout = Omit<ZodInput<typeof OverlayLayoutSchema>, 'children'> & {
  /**
   * 作者声明的直属叠放子项，按稳定标识顺序排列
   * @default []
   */
  children?: Array<IROverlayLayoutItem>;
};

/** 叠放布局编译产物的数据结构，记录容器边界与各子项的定位和锚点解析结果 */
export type OverlayLayoutArtifact = ZodInfer<typeof OverlayLayoutArtifactSchema>;
