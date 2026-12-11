import type { CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { pathClipProvider } from '@retikz/extension';
import type { output as ZodOutput } from 'zod';

import { compileMap } from './pipeline';
import { MapSchema } from './schema';
import type { IRMap } from './schema';

/** 键值映射复合组件的定义对象，用于向核心编译器注册 `standard:map` 的 schema 校验与编译逻辑 */
export const mapDefinition: CompositeDefinition<ZodOutput<typeof MapSchema>, 'standard', 'map'> = defineComposite<
  'standard',
  'map',
  ZodOutput<typeof MapSchema>
>({
  namespace: 'standard',
  type: 'map',
  schema: MapSchema,
  compile: compileMap,
});

/**
 * 创建类型化的键值映射 IR 对象，按原样保留调用方声明的稀疏字段
 *
 * @param input 完整的键值映射声明，需包含 `namespace`、`type` 以及 `entries`、`data` 或 `skeleton` 三种内容来源之一
 * @returns 输入对象的浅拷贝；嵌套属性与原输入共享引用，校验与默认值补齐留待编译阶段执行
 */
export const createMap = (input: IRMap): IRMap => ({ ...input });

/** 键值映射复合组件的按需依赖提供者，供能力解析器自动注册 `standard:map` 及其单元格裁剪所需的路径裁剪扩展 */
export const mapProvider: CoreDependencyProvider = {
  key: { capability: 'composite', namespace: 'standard', type: 'map' },
  dependencies: [pathClipProvider.key],
  makeDefinition: () => mapDefinition,
};
