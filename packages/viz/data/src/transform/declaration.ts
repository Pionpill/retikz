import { NonBlankStringSchema } from '@retikz/foundation';
import type { infer as ZodInfer } from 'zod';
import { strictObject, enum as zodEnum } from 'zod';

import { TransformSchema } from './schema';

/** 校验数据变换的稀疏执行策略，继承完成后缺省回落至内置模式 */
export const DataExecutionSchema = strictObject({
  mode: zodEnum(['builtin', 'external', 'hybrid']).optional().describe('Stage execution policy after inheritance'),
  external: NonBlankStringSchema.optional().describe('Named runtime external provider'),
}).describe('Sparse data execution configuration');

/** 校验包含变换操作与可选执行策略的独立声明包装 */
export const DataTransformDeclarationSchema = strictObject({
  operation: TransformSchema.describe('Data operation independent of execution policy'),
  dataExecution: DataExecutionSchema.optional().describe('Execution overrides for this declaration'),
}).describe('Data transform declaration with optional execution policy');

/** 数据变换执行策略配置 IR */
export type IRDataExecution = ZodInfer<typeof DataExecutionSchema>;

/** 带可选执行策略的数据变换声明 IR */
export type IRDataTransformDeclaration = ZodInfer<typeof DataTransformDeclarationSchema>;
