import { GraphicElementOpacitySchema, NodeSchema, ScopePropsSchema } from '@retikz/core';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { FlexMainDistributionSchema, LayoutGapSchema } from '@retikz/layout';
import { SurfaceSchema } from '@retikz/standard/presentation';
import { array, enum as zodEnum, literal, never, strictObject, string, union } from 'zod';

import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import { GraphProjectableChildSchema } from '../projectable-child';
import { GraphDefaultsSchema, GraphRuleSchema } from '../theme';
import { refineBlockSize } from './refine';

const BlockTextObjectSchema = strictObject({
  text: NodeSchema.shape.text.unwrap().describe('Required Core Node text content for this Block text item.'),
  align: NodeSchema.shape.layout.unwrap().shape.textAlign.describe('Text alignment within the text block.'),
  lineHeight: NodeSchema.shape.layout.unwrap().shape.lineHeight.describe('Text line height.'),
  maxTextWidth: NodeSchema.shape.layout.unwrap().shape.maxTextWidth.describe('Maximum text width before wrapping.'),
  textColor: NodeSchema.shape.style.unwrap().shape.textColor.describe('Local text color override.'),
  font: NodeSchema.shape.style.unwrap().shape.font.describe('Local font configuration.'),
  opacity: GraphicElementOpacitySchema.shape.opacity.describe('Text opacity.'),
});

/** 校验块结构文本的字符串简写或兼容 Core 的文本字段 */
export const BlockTextSchema = union([string(), BlockTextObjectSchema]).describe(
  'Block structure text as a string shorthand or Core-compatible text fields.',
);

/** Block Header 文本区的排列方向 */
const BlockHeaderDirectionSchema = zodEnum(['horizontal', 'vertical']).describe(
  'Physical direction used to arrange the Header title and description.',
);

const blockSurfaceFields = {
  padding: SurfaceSchema.shape.padding.unwrap().optional().describe('Spacing between the content and outer shell.'),
  background: SurfaceSchema.shape.background.describe('Explicit shell background override.'),
  border: SurfaceSchema.shape.border.describe('Explicit shell border; replaces the entire theme border field.'),
  cornerRadius: SurfaceSchema.shape.cornerRadius.unwrap().optional().describe('Shell corner radius.'),
  overflow: SurfaceSchema.shape.overflow.unwrap().optional().describe('Content overflow: visible or clip.'),
};

/** 校验排列图标、文本区域与尾部子项的独立块标题组合节点 */
export const BlockHeaderSchema = strictObject({
  namespace: literal(GRAPH_NAMESPACE).describe('Graph semantic element namespace.'),
  type: literal(GraphType.BlockHeader).describe('Block Header Source composite discriminator.'),
  icon: GraphProjectableChildSchema.optional().describe(
    'Optional arbitrary child placed before the Header text region.',
  ),
  title: BlockTextSchema.describe('Required primary Header title.'),
  description: BlockTextSchema.optional().describe('Optional secondary Header description.'),
  direction: BlockHeaderDirectionSchema.optional().describe(
    'Optional direction for the title and description text region; omitted means vertical.',
  ),
  itemGap: LayoutGapSchema.optional().describe(
    'Optional minimum physical gap between the Header title and description.',
  ),
  justifyContent: FlexMainDistributionSchema.optional().describe(
    'Optional main-axis distribution within the Header title and description text region.',
  ),
  trail: GraphProjectableChildSchema.optional().describe(
    'Optional arbitrary child placed after the Header text region.',
  ),
}).describe('Independent Graph composite arranging an icon, text region and trail child.');

/** 校验将任意子项纵向排列的独立块分节组合节点 */
export const BlockSectionSchema = strictObject({
  namespace: literal(GRAPH_NAMESPACE).describe('Graph semantic element namespace.'),
  type: literal(GraphType.BlockSection).describe('Block Section Source composite discriminator.'),
  ...ScopePropsSchema.shape,
  ...blockSurfaceFields,
  title: BlockTextSchema.optional().describe('Optional Section title placed before its children.'),
  children: array(GraphProjectableChildSchema)
    .optional()
    .describe('Optional ordered arbitrary Core or Tier 2 children.'),
  gap: NonNegativeNumberSchema.optional().describe('Optional vertical gap between Section items in user units.'),
}).describe('Independent Graph composite presenting arbitrary children as a vertical content section.');

const blockRowFields = {
  namespace: literal(GRAPH_NAMESPACE).describe('Graph semantic element namespace.'),
  type: literal(GraphType.BlockRow).describe('Block Row Source composite discriminator.'),
  ...ScopePropsSchema.shape,
  ...blockSurfaceFields,
  gap: NonNegativeNumberSchema.optional().describe('Optional horizontal gap between Row children in user units.'),
};

const BlockRowContentSchema = strictObject({
  children: never().optional(),
  ...blockRowFields,
  content: union([BlockTextSchema, array(BlockTextSchema)]).describe(
    'Block text shorthand lowered to one full-width item or multiple equal-width Row items.',
  ),
});

const BlockRowChildrenSchema = strictObject({
  content: never().optional(),
  ...blockRowFields,
  children: array(GraphProjectableChildSchema)
    .optional()
    .describe('Optional ordered arbitrary Core or Tier 2 children.'),
});

/** 校验横向排列块文本内容或任意直属子项的独立块行组合节点 */
export const BlockRowSchema = union([BlockRowContentSchema, BlockRowChildrenSchema]).describe(
  'Independent Graph composite arranging Block text content or direct arbitrary children horizontally.',
);

/** 校验组合完整 Scope、Surface 与有序子项的可序列化块节点 */
export const BlockSchema = strictObject({
  namespace: literal(GRAPH_NAMESPACE).describe('Graph semantic element namespace.'),
  type: literal(GraphType.Block).describe('Block Source composite discriminator.'),
  ...ScopePropsSchema.shape,
  ...blockSurfaceFields,
  defaultGraph: GraphDefaultsSchema.optional().describe('Optional sparse Graph defaults for visible descendants.'),
  graphRules: array(GraphRuleSchema).optional().describe('Optional ordered Graph rules for visible descendants.'),
  children: array(GraphProjectableChildSchema)
    .optional()
    .describe('Optional ordered arbitrary Core or Tier 2 children.'),
  width: NonNegativeNumberSchema.optional().describe('Optional fixed outer Block width including horizontal padding.'),
  minWidth: NonNegativeNumberSchema.optional().describe(
    'Optional minimum outer Block width including horizontal padding; omitted Source resolves to 240.',
  ),
  gap: NonNegativeNumberSchema.optional().describe('Optional vertical gap between Block children in user units.'),
})
  .superRefine(refineBlockSize)
  .describe('JSON-safe Graph Block combining a complete Scope, Surface and ordered arbitrary children.');
