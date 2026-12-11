import { JsonObjectSchema, NonBlankStringSchema } from '@retikz/foundation';
import { strictObject } from 'zod';
import type { infer as ZodInfer } from 'zod';

/** 校验 Graph 成员谓词引用，包含已注册谓词名及可选 JSON 参数 */
export const GraphPredicateRefSchema = strictObject({
  name: NonBlankStringSchema.describe('Registered member predicate definition name.'),
  params: JsonObjectSchema.optional().describe('JSON parameters validated by the selected predicate definition.'),
}).describe('Reference to one registered Graph member predicate and its JSON parameters.');

export type IRGraphPredicateRef = ZodInfer<typeof GraphPredicateRefSchema>;
