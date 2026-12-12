import { ChildSchema, CompositeBaseSchema, CssColorSchema, NodeSchema, TextBlockSchema } from '@retikz/core';
import type { IRChild, IRNode } from '@retikz/core';
import { NonNegativeNumberSchema, PositiveNumberSchema } from '@retikz/foundation';
import type { WithRequiredProperties } from '@retikz/foundation';
import { FlexLayoutSchema } from '@retikz/layout';
import type { IRFlexLayout } from '@retikz/layout';
import {
  array,
  boolean,
  discriminatedUnion,
  lazy,
  literal,
  strictObject,
  string,
  tuple,
  union,
  enum as zodEnum,
} from 'zod';
import type { ZodType, infer as ZodInfer, input as ZodInput } from 'zod';

import { SurfaceSchema } from '../presentation';
import type { IRSurface } from '../presentation';

const BlockIdentityShape = { ...CompositeBaseSchema.shape, namespace: literal('standard') };

const BlockDrawingSchema: ZodType<IRChild> = lazy(() =>
  union([BlockPartSchema, ChildSchema.refine(child => !isBlockPart(child))]),
);

const flexShape = FlexLayoutSchema.shape;

const surfaceShape = SurfaceSchema.shape;

const BlockRegionSchema = SurfaceSchema.omit({ child: true }).extend({
  ...BlockIdentityShape,
  position: surfaceShape.position.unwrap().optional(),
  overflow: surfaceShape.overflow.unwrap().optional(),
  padding: surfaceShape.padding.unwrap().optional(),
  cornerRadius: surfaceShape.cornerRadius.unwrap().optional(),
  size: flexShape.size.unwrap().optional(),
  gap: flexShape.gap.unwrap().optional(),
  alignItems: flexShape.alignItems.unwrap().optional(),
  justifyContent: flexShape.justifyContent.unwrap().optional(),
  children: array(BlockDrawingSchema).optional(),
});

const { type: _nodeType, ...nodeFields } = NodeSchema.shape;
void _nodeType;

const BlockTextOptionsShape = {
  ...nodeFields,
  position: NodeSchema.shape.position.unwrap().optional(),
  text: TextBlockSchema,
};

const BlockTextShape = { ...BlockTextOptionsShape, ...BlockIdentityShape };

const BlockColumnRatioSchema = tuple([PositiveNumberSchema, PositiveNumberSchema]).optional();

const BlockFieldDirectionSchema = zodEnum(['row', 'column']).optional();

const BlockFieldTextSchema = union([string(), strictObject(BlockTextOptionsShape)]);

/** 卡片外壳 Schema，按声明顺序纵向堆叠子项并为头部前后缀装饰提供主题强调色 */
export const BlockSchema = BlockRegionSchema.extend({
  type: literal('block'),
  color: CssColorSchema.optional(),
  note: string()
    .optional()
    .describe('Secondary text shown beside the title of a direct header, aligned at the bottom.'),
}).describe('Card shell that stacks its children in order and sets the theme color for header accents.');

/** 卡片头部区域 Schema，横向排布可选前置装饰、纵向内容栈与可选后置装饰 */
export const BlockHeaderSchema = BlockRegionSchema.extend({
  type: literal('blockHeader'),
  prefix: BlockDrawingSchema.optional(),
  suffix: BlockDrawingSchema.optional(),
  contentGap: flexShape.gap.unwrap().optional(),
}).describe('Header row with optional prefix and suffix drawings around a vertical stack of children.');

/** 卡片主体内容区 Schema，按声明顺序纵向堆叠分区及其他子图 */
export const BlockContentSchema = BlockRegionSchema.extend({ type: literal('blockContent') }).describe(
  'Body of a card that stacks sections and other drawings in declaration order.',
);

/** 卡片底部区域 Schema，默认横向排列并靠末端对齐放置操作或附加子图 */
export const BlockFooterSchema = BlockRegionSchema.extend({ type: literal('blockFooter') }).describe(
  'Footer row for actions or other drawings, aligned to the end by default.',
);

/** 卡片内容分区 Schema，支持可选标题、行内摘要、底部附注以及直接子字段的默认排版配置 */
export const BlockSectionSchema = BlockRegionSchema.extend({
  type: literal('blockSection'),
  columnRatio: BlockColumnRatioSchema.describe('Default label and value weights for direct field children.'),
  fieldDirection: BlockFieldDirectionSchema.describe(
    "Default label and value layout direction for direct field children ('row' or 'column').",
  ),
  title: string().optional(),
  hideTitle: boolean()
    .optional()
    .describe('Hide the heading text while retaining the titled section surface and padding.'),
  summary: union([string(), BlockDrawingSchema]).optional(),
  footnote: string().optional().describe('Secondary gray 12px note shown at the bottom of the section.'),
}).describe(
  'Group of drawings with an optional heading and inline summary. Give it an explicit id to target it with a connector.',
);

/** 键值字段行 Schema，支持双列或上下堆叠排布，具名时在首行中点处提供 `in` 与 `out` 连线锚点 */
export const BlockFieldSchema = BlockRegionSchema.omit({ children: true })
  .extend({
    type: literal('blockField'),
    columnRatio: BlockColumnRatioSchema.describe(
      'Positive label and value weights after the gap. Defaults to the section ratio or [1, 2].',
    ),
    direction: BlockFieldDirectionSchema.describe(
      "Label and value layout direction ('row' or 'column'). Defaults to the section fieldDirection or 'row'.",
    ),
    anchorOutset: strictObject({ left: NonNegativeNumberSchema, right: NonNegativeNumberSchema })
      .optional()
      .describe(
        'Horizontal distances beyond the field edges for in/out. Defaults to the direct section padding, otherwise zero.',
      ),
    label: BlockFieldTextSchema.optional().describe(
      'Optional label string or text node options without a type discriminator.',
    ),
    value: BlockFieldTextSchema.describe('Required value string or text node options without a type discriminator.'),
  })
  .describe(
    'Two-column text row. A named field exposes in and out relative to its left and right edges at the first line centers. If the label is absent both follow the value.',
  );

/** 卡片主标题文本 Schema，默认采用 14px、字重 600 与单行省略样式 */
export const BlockTitleSchema = strictObject({ ...BlockTextShape, type: literal('blockTitle') }).describe(
  'Primary title text for a card, styled with a default font weight of 600.',
);

/** 卡片辅助说明文本 Schema，默认采用淡化小字号并支持自动换行，通常紧随主标题之后 */
export const BlockDescriptionSchema = strictObject({ ...BlockTextShape, type: literal('blockDescription') }).describe(
  'Secondary text for a short description, typically placed after the card title.',
);

/** 全部 Standard Block 结构部件按 `type` 区分的判别联合 Schema */
export const BlockPartSchema = discriminatedUnion('type', [
  BlockSchema,
  BlockHeaderSchema,
  BlockContentSchema,
  BlockFooterSchema,
  BlockSectionSchema,
  BlockFieldSchema,
  BlockTitleSchema,
  BlockDescriptionSchema,
]);

const blockTypes = new Set<string>(BlockPartSchema.options.map(schema => schema.shape.type.value));

type SurfaceOptions = Omit<IRSurface, 'type' | 'namespace' | 'child'>;

type FlexOptions = Omit<IRFlexLayout, 'type' | 'namespace' | 'children'>;

/** Block 主标题、辅助说明及字段单元格共用的文本节点配置，继承 Core `IRNode`（不含 `type`）并要求提供 `text` */
export type BlockTextOptions = WithRequiredProperties<Omit<IRNode, 'type'>, 'text'>;

/** `blockField` 中标签与值的排版方向：`'row'` 表示左右双列，`'column'` 表示上下堆叠 */
export type BlockFieldDirection = NonNullable<ZodInfer<typeof BlockFieldDirectionSchema>>;

/**
 * Block 各结构容器共用的表面外观、弹性布局与子项配置
 * @template TChild 容器内子节点类型，默认使用 Core `IRChild`
 */
export type BlockRegionOptions<TChild = IRChild> = SurfaceOptions &
  Pick<FlexOptions, 'size' | 'gap' | 'justifyContent' | 'alignItems'> & {
    /** 容器内按声明顺序排列的子节点列表 */
    children?: Array<TChild>;
  };

/**
 * 卡片外壳 `block` 的配置选项，在公共区域配置基础上支持指定头部主题色与标题旁附注
 * @template TChild 外壳内子节点类型，默认使用 Core `IRChild`
 */
export type BlockOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockSchema>, 'color' | 'note'>;

/**
 * 卡片头部区域 `blockHeader` 的配置选项，支持前置与后置装饰及中间内容区行间距
 * @template TChild 头部槽位接受的子节点类型，默认使用 Core `IRChild`
 */
export type BlockHeaderOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockHeaderSchema>, 'contentGap'> & {
    /** 头部起始端的可选装饰图形（如类型图标），会自动包裹主题色底衬 */
    prefix?: TChild;
    /** 头部末端的可选装饰图形（如类型徽章），会自动包裹主题色底衬 */
    suffix?: TChild;
  };

/**
 * 卡片内容分区 `blockSection` 的配置选项，支持标题、行内摘要、底部附注与字段默认排版
 * @template TChild 分区内容与摘要槽位接受的子节点类型，默认使用 Core `IRChild`
 */
export type BlockSectionOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockSectionSchema>, 'columnRatio' | 'fieldDirection' | 'title' | 'footnote' | 'hideTitle'> & {
    /** 显示在分区标题行末端的行内摘要，可传入纯文本或自定义子节点 */
    summary?: string | TChild;
  };

/** 键值字段行 `blockField` 的配置选项，支持自定义列宽比例、排列方向与首行连线锚点外延距离 */
export type BlockFieldOptions = Omit<BlockRegionOptions, 'children'> &
  Pick<ZodInput<typeof BlockFieldSchema>, 'columnRatio' | 'direction' | 'anchorOutset'> & {
    /** 可选字段标签（纯文本或完整文本节点配置）；省略时仅渲染单列值文本 */
    label?: string | BlockTextOptions;
    /** 必填字段值（纯文本或完整文本节点配置） */
    value: string | BlockTextOptions;
  };

/**
 * 不含 `namespace` 的全部 Block 结构部件联合类型
 * @template TChild 容器槽位接受的子节点类型
 */
export type BlockPart<TChild> =
  | ({ type: 'block' } & BlockOptions<TChild>)
  | ({ type: 'blockHeader' } & BlockHeaderOptions<TChild>)
  | ({ type: 'blockContent' | 'blockFooter' } & BlockRegionOptions<TChild>)
  | ({ type: 'blockSection' } & BlockSectionOptions<TChild>)
  | ({ type: 'blockField' } & BlockFieldOptions)
  | ({ type: 'blockTitle' | 'blockDescription' } & BlockTextOptions);

/** 带 `'standard'` 命名空间的全部 Standard Block 结构部件联合 IR 类型 */
export type IRBlock = { namespace: 'standard' } & BlockPart<IRChild>;

/**
 * 判断一个 Core 子节点是否为 Standard Block 结构部件
 * @param child 待检查的 Core 子节点
 * @returns 若 `child` 属于 `'standard'` 命名空间且 `type` 为任意 Block 部件则返回 `true`
 */
export const isBlockPart = (child: IRChild): child is IRBlock =>
  'namespace' in child && child.namespace === 'standard' && blockTypes.has(child.type);
