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

/** 离散图例项校验 schema，包含稳定标识、视觉样本与可选说明标签 */
export const LegendItemSchema = strictObject({
  /** 图例项在当前图例容器内的非空唯一标识 */
  key: NonBlankStringSchema.describe('Container-local stable identity for this discrete legend item.'),
  /** 用于直观展示该条目样式的可序列化核心子元素 */
  sample: ChildSchema.describe('JSON-safe Core child that visually demonstrates the item.'),
  /** 紧随样本显示的可选说明标签子元素 */
  label: ChildSchema.optional().describe('Optional JSON-safe Core child explaining the sample.'),
}).describe('Canonical discrete item in a Standard Legend.');

/** 离散图例内容校验 schema，定义条目排列方向、折行策略、间距、对齐方式与条目列表 */
export const LegendItemsContentSchema = strictObject({
  /** 内容形态判别字段，固定为离散条目形态 */
  kind: literal(LegendContentKind.Items).describe('Discriminator for a list of discrete sample-label items.'),
  /**
   * 离散图例项沿主轴排列的物理方向
   *
   * @default LegendDirection.Vertical
   */
  direction: zodEnum(LegendDirection)
    .default(LegendDirection.Vertical)
    .describe('Physical main-axis direction used to place items in authored order.'),
  /**
   * 主轴空间受限时是否折分出新的行或列
   *
   * @default LegendWrap.NoWrap
   */
  wrap: zodEnum(LegendWrap)
    .default(LegendWrap.NoWrap)
    .describe('Whether constrained items form additional rows or columns.'),
  /**
   * 相邻行与相邻列之间的间距，传入单个数值时同时作用于行距与列距
   *
   * @default 8
   */
  gap: LayoutRowColumnGapSchema.default(8).describe(
    'Physical gaps between adjacent rows and columns; a number applies uniformly to both axes.',
  ),
  /**
   * 单个图例项中视觉样本与说明标签之间的水平间距
   *
   * @default 8
   */
  sampleGap: LayoutGapSchema.default(8).describe('Horizontal gap between an item sample and its label.'),
  /**
   * 单个图例项中视觉样本与说明标签沿纵轴的对齐方式
   *
   * @default LegendSampleAlignment.Center
   */
  sampleAlign: zodEnum(LegendSampleAlignment)
    .default(LegendSampleAlignment.Center)
    .describe('Physical y-axis alignment between each item sample and label.'),
  /** 按声明顺序排列的离散图例项列表，各项的 `key` 在当前图例内必须唯一 */
  items: array(LegendItemSchema).describe('Discrete legend items in stable authored order.'),
}).describe('Canonical discrete-items content for a Standard Legend.');

/** 连续图例刻度校验 schema，定义刻度标识、沿样本主轴的归一化位置与可选标签 */
export const LegendTickSchema = strictObject({
  /** 刻度在当前图例容器内的非空唯一标识 */
  key: NonBlankStringSchema.describe('Container-local stable identity for this continuous legend tick.'),
  /** 刻度沿连续样本主轴的归一化位置，范围在 `0` 到 `1` 之间 */
  offset: NormalizedFractionSchema.describe('Normalized authored position along the sample main axis.'),
  /** 标注该刻度含义的可选说明子元素 */
  label: ChildSchema.optional().describe('Optional JSON-safe Core child explaining the tick position.'),
}).describe('Canonical normalized tick in a continuous Standard Legend.');

/** 连续图例内容校验 schema，定义单个连续色带样本、主轴方向、标签间距与归一化刻度列表 */
export const LegendRampContentSchema = strictObject({
  /** 内容形态判别字段，固定为连续色带形态 */
  kind: literal(LegendContentKind.Ramp).describe('Discriminator for one continuous sample with normalized ticks.'),
  /**
   * 解析刻度归一化位置所沿用的物理主轴方向
   *
   * @default LegendDirection.Vertical
   */
  direction: zodEnum(LegendDirection)
    .default(LegendDirection.Vertical)
    .describe('Physical axis along which normalized tick offsets are resolved.'),
  /** 呈现连续渐变或标尺样式的视觉样本子元素 */
  sample: ChildSchema.describe('JSON-safe Core child that displays the continuous visual sample.'),
  /**
   * 连续样本边缘到刻度标签区域之间的间距
   *
   * @default 8
   */
  sampleGap: LayoutGapSchema.default(8).describe('Physical gap from the sample to the optional tick-label region.'),
  /** 按归一化位置非递减顺序排列的刻度列表，各刻度的 `key` 在当前图例内必须唯一 */
  ticks: array(LegendTickSchema).describe('Normalized ticks in stable non-decreasing authored order.'),
}).describe('Canonical continuous-ramp content for a Standard Legend.');

/** 离散与连续图例内容的判别联合校验 schema */
const LegendContentSchema = discriminatedUnion('kind', [LegendItemsContentSchema, LegendRampContentSchema]).describe(
  'Structured discrete or continuous content of a Standard Legend.',
);

/** 图例基础字段校验 schema，汇总复合节点标识、作用域属性、标题、容器盒模型与正文内容 */
const LegendBaseSchema = CompositeBaseSchema.extend({
  /** 复合节点命名空间，固定为标准库命名空间 */
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  /** 复合节点类型标识，固定为 `'legend'` */
  type: literal('legend').describe('Composite type for an already-resolved visual legend.'),
  ...ScopePropsSchema.shape,
  /** 显示在图例正文上方的可选标题子元素 */
  title: ChildSchema.optional().describe('Optional JSON-safe Core child displayed above the legend body.'),
  /**
   * 标题与正文之间的垂直间距，仅在标题存在且正文非空时生效
   *
   * @default 8
   */
  titleGap: LayoutGapSchema.default(8).describe(
    'Vertical gap used only when both the title and a non-empty body are present.',
  ),
  /**
   * 标题与正文两个结构块在图例内容区域内的水平对齐方式
   *
   * @default LayoutAlignment.Start
   */
  contentAlign: zodEnum([LayoutAlignment.Start, LayoutAlignment.Center, LayoutAlignment.End])
    .default(LayoutAlignment.Start)
    .describe('Physical x-axis alignment of title and body structural blocks within the Legend content box.'),
  ...LayoutContainerBoxSchema.shape,
  /** 离散条目列表或连续色带刻度形式的图例正文内容 */
  content: LegendContentSchema.describe('Already-resolved discrete or continuous legend presentation.'),
});

type InputLegendRefinement = ZodInfer<typeof LegendBaseSchema>;

/** 校验离散条目或连续刻度的 `key` 在当前图例内不存在重复 */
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

/** 执行图例跨字段约束校验，包括标识唯一性以及连续刻度 `offset` 的非递减顺序 */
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

/**
 * 标准图例复合节点校验 schema
 *
 * 在基础字段校验之外，额外检查离散条目或连续刻度的 `key` 唯一性，并要求连续图例刻度的 `offset` 按声明顺序非递减
 */
export const LegendSchema = LegendBaseSchema.superRefine(refineLegend).describe(
  'Canonical JSON-safe Standard Legend composite.',
);

/** 参与顺序与标识唯一性校验的图例产物条目最小结构 */
type LegendAuthoredArtifactEntry = {
  key: string;
  sourceIndex: number;
};

/** 校验图例产物条目列表的 `sourceIndex` 与数组下标严格一致且 `key` 无重复 */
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

/** 图例呈现区域几何校验 schema，汇总区域内各子元素的分配边界并集与视觉边界并集 */
export const LegendArtifactGeometrySchema = strictObject({
  /** 区域内各子元素平移后的实际分配边界并集 */
  allocationBounds: LayoutArtifactRectSchema.describe('Union of translated real child allocation bounds.'),
  /** 区域内各子元素平移后的保守视觉边界并集 */
  visualBounds: LayoutArtifactRectSchema.describe('Union of translated conservative child visual bounds.'),
}).describe('Observable geometry shared by one Legend presentation region.');

/** 单个图例子元素放置产物校验 schema，记录布局槽位、分配边界、视觉边界与平移量 */
export const LegendPlacedChildArtifactSchema = LayoutArtifactItemBaseSchema.omit({
  key: true,
  sourceIndex: true,
  marginBounds: true,
}).describe('Observable slot, placement, and bounds for one Legend child.');

/** 单个离散图例项编译产物校验 schema，包含标识、来源索引、整体几何及样本与标签放置信息 */
const LegendItemArtifactSchema = strictObject({
  /** 对应图例项的稳定标识 */
  key: NonBlankStringSchema.describe('Stable authored item identity.'),
  /** 对应图例项在原始声明列表中的零基索引 */
  sourceIndex: NonNegativeIntegerSchema.describe('Zero-based authored item order.'),
  /** 样本与可选标签共同构成的分配边界与视觉边界 */
  geometry: LegendArtifactGeometrySchema.describe('Union geometry of the sample and optional label.'),
  /** 视觉样本的最终放置几何结果 */
  sample: LegendPlacedChildArtifactSchema.describe('Resolved sample placement.'),
  /** 说明标签的最终放置几何结果，未声明标签时为 `null` */
  label: LegendPlacedChildArtifactSchema.nullable().describe('Resolved label placement, or null when omitted.'),
}).describe('Resolved identity, geometry, and child placements for one discrete Legend item.');

/** 离散图例编译产物校验 schema，包含容器几何、标题位置、正文边界以及各项放置结果 */
export const LegendItemsArtifactSchema = strictObject({
  /** 产物形态判别字段，固定为离散条目形态 */
  kind: literal(LegendContentKind.Items).describe('Discriminator for a discrete-items Legend artifact.'),
  /** 图例容器整体的分配边界与内容区域边界 */
  container: LayoutArtifactContainerSchema.describe('Resolved Legend container geometry.'),
  /** 标题子元素的最终放置结果，未声明标题时为 `null` */
  title: LegendPlacedChildArtifactSchema.nullable().describe('Resolved title placement, or null when omitted.'),
  /** 所有已放置图例项及其结构间距的联合边界，条目列表为空时为 `null` */
  bodyBounds: LayoutArtifactRectSchema.nullable().describe(
    'Union of placed item allocations and structural gaps, or null when there are no items.',
  ),
  /** 按原始声明顺序排列的离散图例项产物列表 */
  items: array(LegendItemArtifactSchema).describe('Discrete item artifacts in stable authored order.'),
})
  .superRefine((artifact, context) => refineLegendAuthoredArtifactEntries(artifact.items, 'items', context))
  .describe('Typed artifact for a resolved discrete-items Standard Legend.');

/** 连续图例单个刻度编译产物校验 schema，包含标识、来源索引、样本边缘锚点与可选标签位置 */
const LegendTickArtifactSchema = strictObject({
  /** 对应刻度的稳定标识 */
  key: NonBlankStringSchema.describe('Stable authored tick identity.'),
  /** 对应刻度在原始声明列表中的零基索引 */
  sourceIndex: NonNegativeIntegerSchema.describe('Zero-based authored tick order.'),
  /** 根据归一化位置计算出的刻度物理锚点，位于图例分配坐标系内 */
  anchor: strictObject({
    /** 刻度锚点的横坐标 */
    x: number().describe('Finite horizontal anchor in Legend allocation coordinates.'),
    /** 刻度锚点的纵坐标 */
    y: number().describe('Finite vertical anchor in Legend allocation coordinates.'),
  }).describe('Sample-derived physical anchor for this normalized tick.'),
  /** 刻度标签的最终放置几何结果，未声明标签时为 `null` */
  label: LegendPlacedChildArtifactSchema.nullable().describe('Resolved tick label placement, or null when omitted.'),
}).describe('Resolved identity, anchor, and optional label placement for one continuous Legend tick.');

/** 连续图例编译产物校验 schema，包含容器几何、标题位置、正文边界、样本与各刻度放置结果 */
export const LegendRampArtifactSchema = strictObject({
  /** 产物形态判别字段，固定为连续色带形态 */
  kind: literal(LegendContentKind.Ramp).describe('Discriminator for a continuous-ramp Legend artifact.'),
  /** 图例容器整体的分配边界与内容区域边界 */
  container: LayoutArtifactContainerSchema.describe('Resolved Legend container geometry.'),
  /** 标题子元素的最终放置结果，未声明标题时为 `null` */
  title: LegendPlacedChildArtifactSchema.nullable().describe('Resolved title placement, or null when omitted.'),
  /** 连续样本与所有非空刻度标签的联合分配边界 */
  bodyBounds: LayoutArtifactRectSchema.describe('Union of the final sample and non-empty tick-label allocations.'),
  /** 连续视觉样本的最终放置结果 */
  sample: LegendPlacedChildArtifactSchema.describe('Resolved continuous sample placement.'),
  /** 按原始声明顺序排列的刻度锚点与标签产物列表 */
  ticks: array(LegendTickArtifactSchema).describe('Tick anchors and labels in stable authored order.'),
})
  .superRefine((artifact, context) => refineLegendAuthoredArtifactEntries(artifact.ticks, 'ticks', context))
  .describe('Typed artifact for a resolved continuous-ramp Standard Legend.');

/** 标准图例编译产物联合校验 schema，按 `kind` 区分离散图例产物与连续图例产物 */
export const LegendArtifactSchema = discriminatedUnion('kind', [
  LegendItemsArtifactSchema,
  LegendRampArtifactSchema,
]).describe('Typed artifact for a resolved Standard Legend.');

/** 离散图例项的可序列化 IR 类型 */
export type IRLegendItem = ZodInfer<typeof LegendItemSchema>;

/** 离散图例内容的可序列化 IR 输入类型，允许省略带有默认值的布局选项 */
export type IRLegendItemsContent = Omit<ZodInput<typeof LegendItemsContentSchema>, 'items'> & {
  /** 按声明顺序排列的样本与标签项列表 */
  items: Array<IRLegendItem>;
};

/** 连续图例刻度的可序列化 IR 类型 */
export type IRLegendTick = ZodInfer<typeof LegendTickSchema>;

/** 连续图例内容的可序列化 IR 输入类型，允许省略带有默认值的方向与间距选项 */
export type IRLegendRampContent = Omit<ZodInput<typeof LegendRampContentSchema>, 'sample' | 'ticks'> &
  Pick<ZodInfer<typeof LegendRampContentSchema>, 'sample' | 'ticks'>;

/** 标准图例复合节点的可序列化 IR 类型 */
export type IRLegend = Omit<ZodInput<typeof LegendSchema>, keyof IRScopeProps | 'title' | 'content'> &
  IRScopeProps &
  Pick<ZodInfer<typeof LegendSchema>, 'title'> & {
    /** 离散条目列表或连续色带刻度二选一的正文内容 */
    content: IRLegendItemsContent | IRLegendRampContent;
  };

/** 图例单个呈现区域的分配边界与视觉边界汇总类型 */
export type LegendArtifactGeometry = ZodInfer<typeof LegendArtifactGeometrySchema>;

/** 图例单个子元素的最终放置几何产物类型 */
export type LegendPlacedChildArtifact = ZodInfer<typeof LegendPlacedChildArtifactSchema>;

/** 离散图例编译后输出的结构化布局产物类型 */
export type LegendItemsArtifact = ZodInfer<typeof LegendItemsArtifactSchema>;

/** 连续图例编译后输出的结构化布局产物类型 */
export type LegendRampArtifact = ZodInfer<typeof LegendRampArtifactSchema>;

/** 标准图例编译后输出的结构化布局产物联合类型 */
export type LegendArtifact = ZodInfer<typeof LegendArtifactSchema>;
