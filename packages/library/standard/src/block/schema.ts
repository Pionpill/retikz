import { ChildSchema, CompositeBaseSchema, CssColorSchema, NodeSchema, TextBlockSchema } from '@retikz/core';
import type { IRChild, IRNode } from '@retikz/core';
import { PositiveNumberSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import type { WithRequiredProperties } from '@retikz/foundation';
import { FlexLayoutSchema } from '@retikz/layout';
import type { IRFlexLayout } from '@retikz/layout';
import {
  array,
  boolean,
  discriminatedUnion,
  enum as enumeration,
  lazy,
  literal,
  strictObject,
  string,
  tuple,
  union,
} from 'zod';
import type { infer as ZodInfer, input as ZodInput, ZodType } from 'zod';

import { SurfaceSchema } from '../presentation';
import type { IRSurface } from '../presentation';

/** 普通 Core Node 的文字角色配置，必须提供交给 Core 测量与编译的 text。 */
export type BlockTextOptions = WithRequiredProperties<Omit<IRNode, 'type'>, 'text'>;

const identity = { ...CompositeBaseSchema.shape, namespace: literal('standard') };
const drawing: ZodType<IRChild> = lazy(() =>
  union([BlockPartSchema, ChildSchema.refine(child => !isBlockPart(child))]),
);
const flex = FlexLayoutSchema.shape;
const surface = SurfaceSchema.shape;
const region = SurfaceSchema.omit({ child: true }).extend({
  ...identity,
  position: surface.position.unwrap().optional(),
  overflow: surface.overflow.unwrap().optional(),
  padding: surface.padding.unwrap().optional(),
  cornerRadius: surface.cornerRadius.unwrap().optional(),
  size: flex.size.unwrap().optional(),
  gap: flex.gap.unwrap().optional(),
  alignItems: flex.alignItems.unwrap().optional(),
  justifyContent: flex.justifyContent.unwrap().optional(),
  children: array(drawing).optional(),
});
const { type: _nodeType, ...nodeFields } = NodeSchema.shape;
const textOptions = {
  ...nodeFields,
  position: NodeSchema.shape.position.unwrap().optional(),
  text: TextBlockSchema,
};

const text = { ...textOptions, ...identity };
const columnRatio = tuple([PositiveNumberSchema, PositiveNumberSchema]).optional();
const fieldDirection = enumeration(['row', 'column']).optional();
const fieldText = union([string(), strictObject(textOptions)]);

export const BlockSchema = region
  .extend({
    type: literal('block'),
    color: CssColorSchema.optional(),
    note: string()
      .optional()
      .describe('Secondary text shown beside the title of a direct header, aligned at the bottom.'),
  })
  .describe('Card shell that stacks its children in order and sets the theme color for header accents.');
export const BlockHeaderSchema = region
  .extend({
    type: literal('blockHeader'),
    prefix: drawing.optional(),
    suffix: drawing.optional(),
    contentGap: flex.gap.unwrap().optional(),
  })
  .describe('Header row with optional prefix and suffix drawings around a vertical stack of children.');
export const BlockContentSchema = region
  .extend({ type: literal('blockContent') })
  .describe('Body of a card that stacks sections and other drawings in declaration order.');
export const BlockFooterSchema = region
  .extend({ type: literal('blockFooter') })
  .describe('Footer row for actions or other drawings, aligned to the end by default.');
export const BlockSectionSchema = region
  .extend({
    type: literal('blockSection'),
    columnRatio: columnRatio.describe('Default label and value weights for direct field children.'),
    fieldDirection: fieldDirection.describe(
      "Default label and value layout direction for direct field children ('row' or 'column').",
    ),
    title: string().optional(),
    hideTitle: boolean()
      .optional()
      .describe('Hide the heading text while retaining the titled section surface and padding.'),
    summary: union([string(), drawing]).optional(),
    footnote: string().optional().describe('Secondary gray 12px note shown at the bottom of the section.'),
  })
  .describe(
    'Group of drawings with an optional heading and inline summary. Give it an explicit id to target it with a connector.',
  );
export const BlockFieldSchema = region
  .omit({ children: true })
  .extend({
    type: literal('blockField'),
    columnRatio: columnRatio.describe(
      'Positive label and value weights after the gap. Defaults to the section ratio or [1, 2].',
    ),
    direction: fieldDirection.describe(
      "Label and value layout direction ('row' or 'column'). Defaults to the section fieldDirection or 'row'.",
    ),
    anchorOutset: strictObject({ left: NonNegativeNumberSchema, right: NonNegativeNumberSchema })
      .optional()
      .describe(
        'Horizontal distances beyond the field edges for in/out. Defaults to the direct section padding, otherwise zero.',
      ),
    label: fieldText.optional().describe('Optional label string or text node options without a type discriminator.'),
    value: fieldText.describe('Required value string or text node options without a type discriminator.'),
  })
  .describe(
    'Two-column text row. A named field exposes in and out relative to its left and right edges at the first line centers. If the label is absent both follow the value.',
  );
export const BlockTitleSchema = strictObject({ ...text, type: literal('blockTitle') }).describe(
  'Primary title text for a card, styled with a default font weight of 600.',
);
export const BlockDescriptionSchema = strictObject({ ...text, type: literal('blockDescription') }).describe(
  'Secondary text for a short description, typically placed after the card title.',
);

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
export function isBlockPart(child: IRChild): child is IRBlock {
  return 'namespace' in child && child.namespace === 'standard' && blockTypes.has(child.type);
}

type SurfaceOptions = Omit<IRSurface, 'type' | 'namespace' | 'child'>;
type FlexOptions = Omit<IRFlexLayout, 'type' | 'namespace' | 'children'>;

export type BlockFieldDirection = NonNullable<ZodInfer<typeof fieldDirection>>;
export type BlockRegionOptions<TChild = IRChild> = SurfaceOptions &
  Pick<FlexOptions, 'size' | 'gap' | 'justifyContent' | 'alignItems'> & { children?: Array<TChild> };
export type BlockOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockSchema>, 'color' | 'note'>;
export type BlockHeaderOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockHeaderSchema>, 'contentGap'> & {
    prefix?: TChild;
    suffix?: TChild;
  };
export type BlockSectionOptions<TChild = IRChild> = BlockRegionOptions<TChild> &
  Pick<ZodInput<typeof BlockSectionSchema>, 'columnRatio' | 'fieldDirection' | 'title' | 'footnote' | 'hideTitle'> & {
    summary?: string | TChild;
  };
export type BlockFieldOptions = Omit<BlockRegionOptions, 'children'> &
  Pick<ZodInput<typeof BlockFieldSchema>, 'columnRatio' | 'direction' | 'anchorOutset'> & {
    label?: string | BlockTextOptions;
    value: string | BlockTextOptions;
  };

export type BlockPart<TChild> =
  | ({ type: 'block' } & BlockOptions<TChild>)
  | ({ type: 'blockHeader' } & BlockHeaderOptions<TChild>)
  | ({ type: 'blockContent' | 'blockFooter' } & BlockRegionOptions<TChild>)
  | ({ type: 'blockSection' } & BlockSectionOptions<TChild>)
  | ({ type: 'blockField' } & BlockFieldOptions)
  | ({ type: 'blockTitle' | 'blockDescription' } & BlockTextOptions);
export type IRBlock = { namespace: 'standard' } & BlockPart<IRChild>;
