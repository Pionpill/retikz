import type { CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import type { output as ZodOutput } from 'zod';

import { compileArray } from './pipeline';
import { ArraySchema } from './schema';
import type { IRArray } from './schema';

/** 数组复合组件的定义对象，用于向核心编译器注册 `standard:array` 的 schema 校验与编译逻辑 */
export const arrayDefinition: CompositeDefinition<ZodOutput<typeof ArraySchema>, 'standard', 'array'> = defineComposite<
  'standard',
  'array',
  ZodOutput<typeof ArraySchema>
>({
  namespace: 'standard',
  type: 'array',
  schema: ArraySchema,
  compile: compileArray,
});

/**
 * 创建类型化的数组 IR 对象，按原样保留调用方声明的稀疏字段
 *
 * @param input 完整的数组声明，需包含 `namespace`、`type` 以及 `items`、`data` 或 `skeleton` 三种内容来源之一
 * @returns 输入对象的浅拷贝；嵌套属性与原输入共享引用，校验与默认值补齐留待编译阶段执行
 */
export const createArray = (input: IRArray): IRArray => ({ ...input });

/** 数组复合组件的按需依赖提供者，供能力解析器自动注册 `standard:array` 及其单元格裁剪所需的路径裁剪扩展 */
export const arrayProvider: CoreDependencyProvider = {
  key: { capability: 'composite', namespace: 'standard', type: 'array' },
  dependencies: [pathClipProvider.key],
  makeDefinition: () => arrayDefinition,
};
