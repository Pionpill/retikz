import { ChildSchema, CompositeBaseSchema, ScopePropsSchema } from '@retikz/core';
import type { IRScopeProps } from '@retikz/core';
import { NonBlankStringSchema, NonNegativeIntegerSchema, NormalizedFractionSchema } from '@retikz/foundation';
import {
  LayoutAlignment,
  LayoutArtifactContainerSchema,
  LayoutArtifactItemBaseSchema,
  LayoutArtifactRectSchema,
  LayoutContainerBoxSchema,
  LayoutGapSchema,
  LayoutRowColumnGapSchema,
} from '@retikz/layout';
import { array, discriminatedUnion, enum as zodEnum, literal, number, strictObject } from 'zod';
import type { infer as ZodInfer, RefinementCtx, input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { LegendContentKind, LegendDirection, LegendSampleAlignment, LegendWrap } from './constants';

/** 校验离散图例项的容器内标识、视觉样本与可选说明子项 */
export const LegendItemSchema = strictObject({
  key: NonBlankStringSchema.describe('Container-local stable identity for this discrete legend item.'),
  sample: ChildSchema.describe('JSON-safe Core child that visually demonstrates the item.'),
  label: ChildSchema.optional().describe('Optional JSON-safe Core child explaining the sample.'),
}).describe('Canonical discrete item in a Standard Legend.');

/** 校验离散样本与标签的有序布局，包括方向、换行与间距 */
export const LegendItemsContentSchema = strictObject({
  kind: literal(LegendContentKind.Items).describe('Discriminator for a list of discrete sample-label items.'),
  direction: zodEnum(LegendDirection)
    .default(LegendDirection.Vertical)
    .describe('Physical main-axis direction used to place items in authored order.'),
  wrap: zodEnum(LegendWrap)
    .default(LegendWrap.NoWrap)
    .describe('Whether constrained items form additional rows or columns.'),
  gap: LayoutRowColumnGapSchema.default(8).describe(
    'Physical gaps between adjacent rows and columns; a number applies uniformly to both axes.',
  ),
  sampleGap: LayoutGapSchema.default(8).describe('Horizontal gap between an item sample and its label.'),
  sampleAlign: zodEnum(LegendSampleAlignment)
    .default(LegendSampleAlignment.Center)
    .describe('Physical y-axis alignment between each item sample and label.'),
  items: array(LegendItemSchema).describe('Discrete legend items in stable authored order.'),
}).describe('Canonical discrete-items content for a Standard Legend.');

/** 校验连续图例刻度的容器内标识、归一化位置与可选标签 */
export const LegendTickSchema = strictObject({
  key: NonBlankStringSchema.describe('Container-local stable identity for this continuous legend tick.'),
  offset: NormalizedFractionSchema.describe('Normalized authored position along the sample main axis.'),
  label: ChildSchema.optional().describe('Optional JSON-safe Core child explaining the tick position.'),
}).describe('Canonical normalized tick in a continuous Standard Legend.');

/** 校验连续图例的单个样本、排列方向及归一化刻度列表 */
export const LegendRampContentSchema = strictObject({
  kind: literal(LegendContentKind.Ramp).describe('Discriminator for one continuous sample with normalized ticks.'),
  direction: zodEnum(LegendDirection)
    .default(LegendDirection.Vertical)
    .describe('Physical axis along which normalized tick offsets are resolved.'),
  sample: ChildSchema.describe('JSON-safe Core child that displays the continuous visual sample.'),
  sampleGap: LayoutGapSchema.default(8).describe('Physical gap from the sample to the optional tick-label region.'),
  ticks: array(LegendTickSchema).describe('Normalized ticks in stable non-decreasing authored order.'),
}).describe('Canonical continuous-ramp content for a Standard Legend.');

const LegendContentSchema = discriminatedUnion('kind', [LegendItemsContentSchema, LegendRampContentSchema]).describe(
  'Structured discrete or continuous content of a Standard Legend.',
);

const LegendBaseSchema = CompositeBaseSchema.extend({
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('legend').describe('Composite type for an already-resolved visual legend.'),
  ...ScopePropsSchema.shape,
  title: ChildSchema.optional().describe('Optional JSON-safe Core child displayed above the legend body.'),
  titleGap: LayoutGapSchema.default(8).describe(
    'Vertical gap used only when both the title and a non-empty body are present.',
  ),
  contentAlign: zodEnum([LayoutAlignment.Start, LayoutAlignment.Center, LayoutAlignment.End])
    .default(LayoutAlignment.Start)
    .describe('Physical x-axis alignment of title and body structural blocks within the Legend content box.'),
  ...LayoutContainerBoxSchema.shape,
  content: LegendContentSchema.describe('Already-resolved discrete or continuous legend presentation.'),
});

type InputLegendRefinement = ZodInfer<typeof LegendBaseSchema>;

const refineLegendKeys = (
  entries: ReadonlyArray<{ key: string }>,
  pathPrefix: 'items' | 'ticks',
  context: RefinementCtx,
): void => {
  const seenKeys = new Set<string>();

  entries.forEach((entry, index) => {
    if (seenKeys.has(entry.key)) {
      context.addIssue({
        code: 'custom',
        path: ['content', pathPrefix, index, 'key'],
        message: `Duplicate Legend key '${entry.key}'.`,
      });
    }

    seenKeys.add(entry.key);
  });
};

const refineLegend = (legend: InputLegendRefinement, context: RefinementCtx): void => {
  if (legend.content.kind === LegendContentKind.Items) {
    refineLegendKeys(legend.content.items, 'items', context);
    return;
  }

  refineLegendKeys(legend.content.ticks, 'ticks', context);
  legend.content.ticks.forEach((tick, index) => {
    const previous = legend.content.kind === LegendContentKind.Ramp ? legend.content.ticks[index - 1] : undefined;
    if (previous !== undefined && tick.offset < previous.offset) {
      context.addIssue({
        code: 'custom',
        path: ['content', 'ticks', index, 'offset'],
        message: 'Legend tick offsets must be in non-decreasing authored order.',
      });
    }
  });
};

/** 校验离散或连续图例的可序列化输入，并检查内容相关约束 */
export const LegendSchema = LegendBaseSchema.superRefine(refineLegend).describe(
  'Canonical JSON-safe Standard Legend composite.',
);

/** 参与 authored identity 校验的 Legend artifact 条目 */
type LegendAuthoredArtifactEntry = {
  key: string;
  sourceIndex: number;
};

/** 校验 Legend artifact 条目的 authored identity 与连续顺序 */
const refineLegendAuthoredArtifactEntries = (
  entries: Array<LegendAuthoredArtifactEntry>,
  path: 'items' | 'ticks',
  context: RefinementCtx,
) => {
  const keys = new Set<string>();
  entries.forEach((entry, index) => {
    if (entry.sourceIndex !== index) {
      context.addIssue({
        code: 'custom',
        path: [path, index, 'sourceIndex'],
        message: 'sourceIndex must match the authored array order.',
      });
    }

    if (keys.has(entry.key)) {
      context.addIssue({
        code: 'custom',
        path: [path, index, 'key'],
        message: `Duplicate ${path === 'items' ? 'item' : 'tick'} key '${entry.key}'.`,
      });
    }

    keys.add(entry.key);
  });
};

/** 校验图例子项聚合后的分配边界与视觉边界 */
export const LegendArtifactGeometrySchema = strictObject({
  allocationBounds: LayoutArtifactRectSchema.describe('Union of translated real child allocation bounds.'),
  visualBounds: LayoutArtifactRectSchema.describe('Union of translated conservative child visual bounds.'),
}).describe('Observable geometry shared by one Legend presentation region.');

/** 校验单个图例子项的槽位、实际放置与边界观测结果 */
export const LegendPlacedChildArtifactSchema = LayoutArtifactItemBaseSchema.omit({
  key: true,
  sourceIndex: true,
  marginBounds: true,
}).describe('Observable slot, placement, and bounds for one Legend child.');

const LegendItemArtifactSchema = strictObject({
  key: NonBlankStringSchema.describe('Stable authored item identity.'),
  sourceIndex: NonNegativeIntegerSchema.describe('Zero-based authored item order.'),
  geometry: LegendArtifactGeometrySchema.describe('Union geometry of the sample and optional label.'),
  sample: LegendPlacedChildArtifactSchema.describe('Resolved sample placement.'),
  label: LegendPlacedChildArtifactSchema.nullable().describe('Resolved label placement, or null when omitted.'),
}).describe('Resolved identity, geometry, and child placements for one discrete Legend item.');

/** 校验离散图例编译产物中的容器、行布局与各项放置结果 */
export const LegendItemsArtifactSchema = strictObject({
  kind: literal(LegendContentKind.Items).describe('Discriminator for a discrete-items Legend artifact.'),
  container: LayoutArtifactContainerSchema.describe('Resolved Legend container geometry.'),
  title: LegendPlacedChildArtifactSchema.nullable().describe('Resolved title placement, or null when omitted.'),
  bodyBounds: LayoutArtifactRectSchema.nullable().describe(
    'Union of placed item allocations and structural gaps, or null when there are no items.',
  ),
  items: array(LegendItemArtifactSchema).describe('Discrete item artifacts in stable authored order.'),
})
  .superRefine((artifact, context) => refineLegendAuthoredArtifactEntries(artifact.items, 'items', context))
  .describe('Typed artifact for a resolved discrete-items Standard Legend.');

const LegendTickArtifactSchema = strictObject({
  key: NonBlankStringSchema.describe('Stable authored tick identity.'),
  sourceIndex: NonNegativeIntegerSchema.describe('Zero-based authored tick order.'),
  anchor: strictObject({
    x: number().describe('Finite horizontal anchor in Legend allocation coordinates.'),
    y: number().describe('Finite vertical anchor in Legend allocation coordinates.'),
  }).describe('Sample-derived physical anchor for this normalized tick.'),
  label: LegendPlacedChildArtifactSchema.nullable().describe('Resolved tick label placement, or null when omitted.'),
}).describe('Resolved identity, anchor, and optional label placement for one continuous Legend tick.');

/** 校验连续图例编译产物中的样本、刻度与标签放置结果 */
export const LegendRampArtifactSchema = strictObject({
  kind: literal(LegendContentKind.Ramp).describe('Discriminator for a continuous-ramp Legend artifact.'),
  container: LayoutArtifactContainerSchema.describe('Resolved Legend container geometry.'),
  title: LegendPlacedChildArtifactSchema.nullable().describe('Resolved title placement, or null when omitted.'),
  bodyBounds: LayoutArtifactRectSchema.describe('Union of the final sample and non-empty tick-label allocations.'),
  sample: LegendPlacedChildArtifactSchema.describe('Resolved continuous sample placement.'),
  ticks: array(LegendTickArtifactSchema).describe('Tick anchors and labels in stable authored order.'),
})
  .superRefine((artifact, context) => refineLegendAuthoredArtifactEntries(artifact.ticks, 'ticks', context))
  .describe('Typed artifact for a resolved continuous-ramp Standard Legend.');

/** 按 kind 校验离散图例或连续图例的编译观测产物 */
export const LegendArtifactSchema = discriminatedUnion('kind', [
  LegendItemsArtifactSchema,
  LegendRampArtifactSchema,
]).describe('Typed artifact for a resolved Standard Legend.');

/** 持久化的 Legend 离散条目 */
export type IRLegendItem = ZodInfer<typeof LegendItemSchema>;

/** 持久化的 Legend 离散内容 */
export type IRLegendItemsContent = Omit<ZodInput<typeof LegendItemsContentSchema>, 'items'> & {
  /** 按作者顺序排列的样本与标签项 */
  items: Array<IRLegendItem>;
};

/** 持久化的 Legend 连续刻度 */
export type IRLegendTick = ZodInfer<typeof LegendTickSchema>;

/** 持久化的 Legend 连续样本内容 */
export type IRLegendRampContent = Omit<ZodInput<typeof LegendRampContentSchema>, 'sample' | 'ticks'> &
  Pick<ZodInfer<typeof LegendRampContentSchema>, 'sample' | 'ticks'>;

/** 持久化的 Standard Legend composite */
export type IRLegend = Omit<ZodInput<typeof LegendSchema>, keyof IRScopeProps | 'title' | 'content'> &
  IRScopeProps &
  Pick<ZodInfer<typeof LegendSchema>, 'title'> & {
    /** 选择离散项列表或连续样本刻度的互斥内容分支 */
    content: IRLegendItemsContent | IRLegendRampContent;
  };

/** Legend 呈现区域的可观察几何 */
export type LegendArtifactGeometry = ZodInfer<typeof LegendArtifactGeometrySchema>;

/** Legend 单个 child 的可观察 placement */
export type LegendPlacedChildArtifact = ZodInfer<typeof LegendPlacedChildArtifactSchema>;

/** 离散条目 Legend 的 typed artifact */
export type LegendItemsArtifact = ZodInfer<typeof LegendItemsArtifactSchema>;

/** 连续样本 Legend 的 typed artifact */
export type LegendRampArtifact = ZodInfer<typeof LegendRampArtifactSchema>;

/** Standard Legend 的 typed artifact */
export type LegendArtifact = ZodInfer<typeof LegendArtifactSchema>;
