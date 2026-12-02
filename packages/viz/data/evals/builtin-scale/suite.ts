import { resolveScaleRegistry } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { parameterCases } from './cases/parameters.eval';

/** 从实际注册表读取每个映射的精确参数，不复制私有 schema */
export const suites = Object.entries(parameterCases).map(([type, cases]) => {
  const definition = resolveScaleRegistry().get(type);
  if (!definition) throw new Error('缺少内置映射：' + type);
  return { type, suite: createDataEvalSuite(definition.paramsSchema, cases) };
});
