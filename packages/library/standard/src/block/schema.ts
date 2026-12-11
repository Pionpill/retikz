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

/** 卡片外壳 Schema，按顺序堆叠子项并为头部徽章提供主题色 */
export const BlockSchema = BlockRegionSchema.extend({
  type: literal('block'),
  color: CssColorSchema.optional(),
  note: string()
    .optional()
    .describe('Secondary text shown beside the title of a direct header, aligned at the bottom.'),
}).describe('Card shell that stacks its children in order and sets the theme color for header accents.');

/** 头部区域 Schema，支持前置/后置装饰与纵向标题堆叠 */
export const BlockHeaderSchema = BlockRegionSchema.extend({
  type: literal('blockHeader'),
  prefix: BlockDrawingSchema.optional(),
  suffix: BlockDrawingSchema.optional(),
  contentGap: flexShape.gap.unwrap().optional(),
}).describe('Header row with optional prefix and suffix drawings around a vertical stack of children.');

/** 内容主体 Schema，按声明顺序堆叠分区与其他子图 */
export const BlockContentSchema = BlockRegionSchema.extend({ type: literal('blockContent') }).describe(
  'Body of a card that stacks sections and other drawings in declaration order.',
);

/** 底部区域 Schema，默认靠末端对齐放置操作或附加子图 */
export const BlockFooterSchema = BlockRegionSchema.extend({ type: literal('blockFooter') }).describe(
  'Footer row for actions or other drawings, aligned to the end by default.',
);

/** 分区容器 Schema，可带标题、行内摘要、底部注释与默认字段排版 */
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

/** 双列键值字段行 Schema，具名字段发布首行中点处的 in/out 锚点 */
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

/** 主标题文字 Schema，默认字重 600 */
export const BlockTitleSchema = strictObject({ ...BlockTextShape, type: literal('blockTitle') }).describe(
  'Primary title text for a card, styled with a default font weight of 600.',
);

/** 辅助说明文字 Schema，通常紧随主标题之后 */
export const BlockDescriptionSchema = strictObject({ ...BlockTextShape, type: literal('blockDescription') }).describe(
  'Secondary text for a short description, typically placed after the card title.',
);

/** 全部 Block 结构部件的判别联合 Schema */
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

/** 普通 Core Node 的文字角色配置，必须提供交给 Core 测量与编译的 text */
export type BlockTextOptions = WithRequiredProperties<Omit<IRNode, 'type'>, 'text'>;

/** BlockField 标签与值的排版方向 */
export type BlockFieldDirection = NonNullable<ZodInfer<typeof BlockFieldDirectionSchema>>;

/** Block 各结构容器共用的表面与弹性布局配置 */
export type BlockRegionOptions<TChild = IRChild> = SurfaceOptions &
  Pick<FlexOptions, 'size' | 'gap' | 'justifyContent' | 'alignItems'> & { children?: Array<TChild> };

/** Block 外壳的配置项 */
export type BlockOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockSchema>, 'color' | 'note'>;

/** BlockHeader 的配置项 */
export type BlockHeaderOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockHeaderSchema>, 'contentGap'> & {
    prefix?: TChild;
    suffix?: TChild;
  };

/** BlockSection 的配置项 */
export type BlockSectionOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockSectionSchema>, 'columnRatio' | 'fieldDirection' | 'title' | 'footnote' | 'hideTitle'> & {
    summary?: string | TChild;
  };

/** BlockField 的配置项 */
export type BlockFieldOptions = Omit<BlockRegionOptions, 'children'> &
  Pick<ZodInput<typeof BlockFieldSchema>, 'columnRatio' | 'direction' | 'anchorOutset'> & {
    label?: string | BlockTextOptions;
    value: string | BlockTextOptions;
  };

/** 去除命名空间后的任意 Block 结构部件联合类型 */
export type BlockPart<TChild> =
  | ({ type: 'block' } & BlockOptions<TChild>)
  | ({ type: 'blockHeader' } & BlockHeaderOptions<TChild>)
  | ({ type: 'blockContent' | 'blockFooter' } & BlockRegionOptions<TChild>)
  | ({ type: 'blockSection' } & BlockSectionOptions<TChild>)
  | ({ type: 'blockField' } & BlockFieldOptions)
  | ({ type: 'blockTitle' | 'blockDescription' } & BlockTextOptions);

/** 持久化的 Standard Block Source 联合类型 */
export type IRBlock = { namespace: 'standard' } & BlockPart<IRChild>;

/** 判断一个 Core 子图是否为 Standard Block 结构部件 */
export const isBlockPart = (child: IRChild): child is IRBlock =>
  'namespace' in child && child.namespace === 'standard' && blockTypes.has(child.type);
