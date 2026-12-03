import type { ZodType } from 'zod';
import { ZodLiteral, ZodObject } from 'zod';

import { RetikzDataError } from '../error';

/**
 * 从统计归约或行选择器的定义 schema 中提取唯一注册键
 * @description schema 必须是对象，且 `kind` 字段必须声明为非空字符串字面量
 * @param schema 算子定义的对象 schema
 * @returns `kind` 字面量对应的字符串值
 * @throws {RetikzDataError} `schema` 不是对象，或 `kind` 不是非空字符串字面量
 */
export const extractStatisticOperation = (schema: ZodType): string => {
  if (!(schema instanceof ZodObject)) {
    throw new RetikzDataError('data: statistic registration schema must be a ZodObject with a literal kind field');
  }

  const kindSchema = schema.shape.kind;
  if (!(kindSchema instanceof ZodLiteral) || typeof kindSchema.value !== 'string' || kindSchema.value.length === 0) {
    throw new RetikzDataError('data: statistic registration schema must declare kind as a non-empty z.literal string');
  }

  return kindSchema.value;
};
