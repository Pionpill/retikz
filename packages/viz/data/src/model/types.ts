import type { infer as ZodInfer } from 'zod';

import type { DataModelSchema, DataReferenceSchema, FieldDefinitionSchema, ScalarValueSchema } from './schema';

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
