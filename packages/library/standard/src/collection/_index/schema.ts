import { GraphicColorSchema, GraphicElementOpacitySchema, TextVisualSchema } from '@retikz/core';
import { NonNegativeIntegerSchema } from '@retikz/foundation';
import { array, enum as zodEnum, never, strictObject, string, union } from 'zod';

/** 校验集合外侧索引标签的文本外观（复用节点文本、颜色与元素不透明度字段），不受单个单元格样式覆写的影响 */
export const CollectionIndexStyleSchema = strictObject({
  ...TextVisualSchema.shape,
  ...GraphicColorSchema.shape,
  ...GraphicElementOpacitySchema.shape,
}).describe('Index text appearance; cell-level styles do not affect indices.');

/** 集合索引标签共用的摆放位置与外观基础结构 */
const CollectionIndexBaseSchema = strictObject({
  position: zodEnum(['before', 'after'])
    .default('before')
    .describe('Before means above a row or left of a column; after means below or right.'),
  style: CollectionIndexStyleSchema.optional().describe(
    'Index text appearance; cell-level styles do not affect indices.',
  ),
});

/**
 * 校验集合外侧索引条的摆放位置及内容来源
 * @description `position` 默认为 `'before'`（横向位于上方、纵向位于左侧），设为 `'after'` 时位于下方或右侧。
 * 自动编号与自定义标签两种来源互斥：传入 `start`（默认 `0`）按连续非负整数编号；传入 `labels` 按单元格顺序显示标签，空字符串隐藏对应标签且长度须与单元格数一致
 */
export const CollectionIndexOptionsSchema = union([
  CollectionIndexBaseSchema.extend({
    start: NonNegativeIntegerSchema.default(0).describe('First displayed index; not cell identity.'),
    labels: never().optional().describe('Not accepted in this input branch.'),
  }),
  CollectionIndexBaseSchema.extend({
    labels: array(string()).describe(
      'Outside labels in cell order; empty text hides a label. Length must match cells.',
    ),
    start: never().optional().describe('Not accepted in this input branch.'),
  }),
]).describe('Index strip placement and either automatic numbering or explicit labels.');
