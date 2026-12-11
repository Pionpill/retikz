import { createOpenStringSchema, JsonObjectSchema } from '@retikz/foundation';
import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** 内置单元格呈现器名称枚举 */
export const BuiltinTableCellPresentation = {
  /** 默认文本呈现器，将格式化后的文本输出为 Core 文本节点 */
  Text: 'text',
} as const;

/** 校验内置与自定义注册的单元格呈现器名称 */
export const TableCellPresentationNameSchema = createOpenStringSchema(BuiltinTableCellPresentation).describe(
  'Exact registered Cell presentation provider name. Whitespace is preserved.',
);

/** 校验单元格呈现能力的注册名称与 JSON 选项 */
export const TablePresentationRefSchema = strictObject({
  name: TableCellPresentationNameSchema,
  options: JsonObjectSchema.optional().describe('JSON options validated by the selected presentation provider.'),
}).describe('Reference to a registered Cell presentation provider and its JSON options.');

/** 单元格呈现器引用 IR */
export type IRTablePresentationRef = ZodInfer<typeof TablePresentationRefSchema>;
