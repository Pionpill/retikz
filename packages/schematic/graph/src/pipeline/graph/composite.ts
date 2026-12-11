import type { CompositeDefinition, CompositeCoreProviderKey, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { blockProviders } from '@retikz/standard/block';
import type { output } from 'zod';

import type { GraphDefinitionOptions } from '../../contract';
import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraphDefinitionOptions, resolveGraphRuntimeOptions } from '../../providers';
import { GraphSchema } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import { entityProviderKey } from '../entity';
import { groupProviderKey } from '../group';
import { relationProviderKey } from '../relation';
import { createCompileGraph } from './compile';

/**
 * 基于已解析的 Graph 注册表创建 Graph 根复合组件定义
 *
 * @param options 已校验的 Graph 扩展注册表集合
 * @returns 可供 Core 编译消费的 Graph 复合组件定义
 */
export const createGraphDefinitionFromOptions = (
  options: GraphDefinitionRegistries,
): CompositeDefinition<output<typeof GraphSchema>, typeof GRAPH_NAMESPACE, typeof GraphType.Graph> =>
  defineComposite<typeof GRAPH_NAMESPACE, typeof GraphType.Graph, output<typeof GraphSchema>>({
    namespace: GRAPH_NAMESPACE,
    type: GraphType.Graph,
    schema: GraphSchema,
    compile: createCompileGraph(options),
  });

/**
 * 创建使用指定扩展配置的 Graph 根复合组件定义
 *
 * @param options 自定义实体、关系与主题扩展配置，默认仅包含内置定义
 * @returns Graph 复合组件定义
 * @throws {RetikzGraphError} 扩展配置存在重复、缺失引用或约束冲突时抛出
 */
export const createGraphDefinition = (
  options: GraphDefinitionOptions = {},
): CompositeDefinition<output<typeof GraphSchema>, typeof GRAPH_NAMESPACE, typeof GraphType.Graph> =>
  createGraphDefinitionFromOptions(resolveGraphDefinitionOptions(options));

/** 使用内置注册表的默认 Graph 根复合组件定义 */
export const graphDefinition: CompositeDefinition<
  output<typeof GraphSchema>,
  typeof GRAPH_NAMESPACE,
  typeof GraphType.Graph
> = createGraphDefinition();

/** Graph 根复合组件提供者的唯一标识键 */
export const graphProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Graph,
});

/** 合并多处贡献的扩展配置并生成单次编译共享的 Graph 定义 */
const makeGraphDefinition: CoreDependencyProvider<GraphDefinitionOptions>['makeDefinition'] = contributions =>
  createGraphDefinitionFromOptions(resolveGraphRuntimeOptions(contributions));

/**
 * 创建携带指定扩展配置的 Graph 依赖提供者
 *
 * @param options 当前提供者贡献的 Graph 扩展配置，默认为空对象
 * @returns 声明了 Entity、Relation、Group 与 Block 依赖的 Graph 提供者
 */
export const createGraphProvider = (
  options: GraphDefinitionOptions = {},
): CoreDependencyProvider<GraphDefinitionOptions> =>
  Object.freeze({
    key: graphProviderKey,
    dependencies: Object.freeze([
      entityProviderKey,
      relationProviderKey,
      groupProviderKey,
      ...blockProviders.map(provider => provider.key),
    ]),
    params: options,
    makeDefinition: makeGraphDefinition,
  });

/** 使用内置注册表的默认 Graph 依赖提供者 */
export const graphProvider = createGraphProvider();
