import { createOpenStringSchema, JsonObjectSchema } from '@retikz/foundation';
import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** 内置单元格格式化器名称枚举 */
export const BuiltinTableCellFormatter = {
  /** 默认直出格式化器，将标量转为原始字符串 */
  Identity: 'identity',
  /** 数值格式化器，按格式串格式化数字 */
  Number: 'number',
  /** 布尔格式化器，将布尔值映射为自定义文案 */
  Boolean: 'boolean',
} as const;

/** 校验内置与自定义注册的单元格格式化器名称 */
export const TableCellFormatterNameSchema = createOpenStringSchema(BuiltinTableCellFormatter).describe(
  'Exact registered Cell formatter provider name. Whitespace is preserved.',
);

/** 校验单元格格式化能力的注册名称与 JSON 选项 */
export const TableFormatterRefSchema = strictObject({
  name: TableCellFormatterNameSchema,
  options: JsonObjectSchema.optional().describe('JSON options validated by the selected formatter provider.'),
}).describe('Reference to a registered Cell formatter provider and its JSON options.');

/** 单元格格式化器引用 IR */
export type IRTableFormatterRef = ZodInfer<typeof TableFormatterRefSchema>;
