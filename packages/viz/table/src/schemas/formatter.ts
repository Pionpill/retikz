import { createOpenStringSchema, JsonObjectSchema } from '@retikz/foundation';
import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** Table 内置 Cell formatter 名 */
export const BuiltinTableCellFormatter = {
  Identity: 'identity',
  Number: 'number',
  Boolean: 'boolean',
} as const;

/** Table 内置 formatter 与自定义注册名共享的开放名称 schema */
export const TableCellFormatterNameSchema = createOpenStringSchema(BuiltinTableCellFormatter).describe(
  'Exact registered Cell formatter provider name. Whitespace is preserved.',
);

/** 校验单元格格式化能力的注册名称与 JSON 选项 */
export const TableFormatterRefSchema = strictObject({
  name: TableCellFormatterNameSchema,
  options: JsonObjectSchema.optional().describe('JSON options validated by the selected formatter provider.'),
}).describe('Reference to a registered Cell formatter provider and its JSON options.');

/** Cell formatter provider 引用 */
export type IRTableFormatterRef = ZodInfer<typeof TableFormatterRefSchema>;
