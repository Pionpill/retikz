import { createOpenStringSchema, NonBlankStringSchema } from '@retikz/foundation';
import {
  array,
  boolean,
  literal,
  never,
  number,
  strictObject,
  string,
  union,
  enum as zodEnum,
  null as zodNull,
} from 'zod';
import type { infer as ZodInfer } from 'zod';

import { BuiltinDataFieldFormat, BuiltinCategoryOrderMode, FieldMeasurementType } from './constants';

/** 各测量类型共享的字段名称与解析格式 */
const FieldDefinitionBaseSchema = strictObject({
  name: NonBlankStringSchema.describe('Field name or dotted path'),
  format: createOpenStringSchema(BuiltinDataFieldFormat)
    .optional()
    .describe('Value-parsing format; omitted means default coercion'),
});

/** 分类字段的顺序声明；省略时按数据出现顺序 */
const FieldOrderSchema = union([
  createOpenStringSchema(BuiltinCategoryOrderMode),
  array(union([string(), number()])).min(1),
])
  .optional()
  .describe('Category order; omitted means appearance order');

/** 校验字段声明；仅分类字段或待推断为分类的字段可声明类别顺序 */
export const FieldDefinitionSchema = union([
  FieldDefinitionBaseSchema.extend({
    type: literal(FieldMeasurementType.Categorical).describe('Categorical field measurement type'),
    order: FieldOrderSchema,
  }),
  FieldDefinitionBaseSchema.extend({
    type: zodEnum([FieldMeasurementType.Continuous, FieldMeasurementType.Temporal]).describe(
      'Continuous or temporal field measurement type',
    ),
    order: never().optional().describe('Category order is not supported for continuous or temporal fields'),
  }),
  FieldDefinitionBaseSchema.extend({
    type: never().optional().describe('Omitted measurement type; infer from format or data'),
    order: FieldOrderSchema,
  }),
]).describe('Field declaration for type, format, and category order');

/** 校验字段名互不重复的外部数据模型声明 */
export const DataModelSchema = array(FieldDefinitionSchema)
  .superRefine((fields, context) => {
    const names = new Set<string>();
    fields.forEach((field, index) => {
      if (names.has(field.name)) {
        context.addIssue({
          code: 'custom',
          path: [index, 'name'],
          message: `duplicate data model field "${field.name}"`,
        });
      }

      names.add(field.name);
    });
  })
  .describe('External data field declarations with unique names');

/** 校验按名称绑定的外部数据集引用，实际数据保持在 IR 之外 */
export const DataReferenceSchema = strictObject({
  reference: NonBlankStringSchema.describe('External dataset name; data values stay outside the IR'),
  model: DataModelSchema.optional().describe('Optional field declarations'),
}).describe('IR data binding by external dataset name');

/** 校验可 JSON 序列化的字符串、数值、布尔或 null 标量 */
export const ScalarValueSchema = union([string(), number(), boolean(), zodNull()]).describe('JSON scalar value');

/** 单个字段的 IR 声明，包含逻辑字段名及可选的测量类型、解析格式与分类顺序 */
export type IRDataFieldDefinition = ZodInfer<typeof FieldDefinitionSchema>;

/** 字段解析格式名，可以是内置格式名或自定义注册的格式名 */
export type FieldFormat = NonNullable<IRDataFieldDefinition['format']>;

/** 数据模型声明，以字段定义数组描述外部数据集结构，用于严格字段校验与类型推断 */
export type IRDataModel = ZodInfer<typeof DataModelSchema>;

/** IR 中的外部数据集引用，仅保存数据集名称与可选字段模型，实际行数据在运行时注入 */
export type IRDataReference = ZodInfer<typeof DataReferenceSchema>;

/** 可 JSON 序列化的标量值，支持字符串、数字、布尔值与 `null` */
export type IRDataScalarValue = ZodInfer<typeof ScalarValueSchema>;
