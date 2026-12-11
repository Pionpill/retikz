import type { CompositeDefinition, CompositeCoreProviderKey, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { flexLayoutProvider } from '@retikz/layout';
import { blockProviders } from '@retikz/standard/block';
import { surfaceProvider } from '@retikz/standard/presentation';
import type { output } from 'zod';

import type { GraphDefinitionOptions } from '../../contract';
import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraphDefinitionOptions, resolveGraphRuntimeOptions } from '../../providers';
import { GroupSchema } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import { entityProviderKey } from '../entity';
import { relationProviderKey } from '../relation';
import { groupBodyAllocationProviderKey } from './allocation';
import { createCompileGroup } from './compile';

/**
 * 基于已解析的 Graph 注册表创建 Group 复合组件定义
 *
 * @param options 已校验的 Graph 扩展注册表集合
 * @returns 可供 Core 编译消费的 Group 复合组件定义
 */
export const createGroupDefinitionFromOptions = (
  options: GraphDefinitionRegistries,
): CompositeDefinition<output<typeof GroupSchema>, typeof GRAPH_NAMESPACE, typeof GraphType.Group> =>
  defineComposite<typeof GRAPH_NAMESPACE, typeof GraphType.Group, output<typeof GroupSchema>>({
    namespace: GRAPH_NAMESPACE,
    type: GraphType.Group,
    schema: GroupSchema,
    compile: createCompileGroup(options),
  });

/**
 * 创建使用指定扩展配置的 Group 复合组件定义
 *
 * @param options 自定义实体、关系与主题扩展配置，默认仅包含内置定义
 * @returns Group 复合组件定义
 * @throws {RetikzGraphError} 扩展配置存在重复、缺失引用或约束冲突时抛出
 */
export const createGroupDefinition = (
  options: GraphDefinitionOptions = {},
): CompositeDefinition<output<typeof GroupSchema>, typeof GRAPH_NAMESPACE, typeof GraphType.Group> =>
  createGroupDefinitionFromOptions(resolveGraphDefinitionOptions(options));

/** 使用内置注册表的默认 Group 复合组件定义 */
export const groupDefinition: CompositeDefinition<
  output<typeof GroupSchema>,
  typeof GRAPH_NAMESPACE,
  typeof GraphType.Group
> = createGroupDefinition();

/** Group 复合组件提供者的唯一标识键 */
export const groupProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Group,
});

const makeGroupDefinition: CoreDependencyProvider<GraphDefinitionOptions>['makeDefinition'] = contributions =>
  createGroupDefinitionFromOptions(resolveGraphRuntimeOptions(contributions));

/**
 * 创建携带指定扩展配置的 Group 依赖提供者
 *
 * @param options 当前提供者贡献的 Graph 扩展配置，默认为空对象
 * @returns 声明了 Block、Entity、Relation、布局与外框依赖的 Group 提供者
 */
export const createGroupProvider = (
  options: GraphDefinitionOptions = {},
): CoreDependencyProvider<GraphDefinitionOptions> =>
  Object.freeze({
    key: groupProviderKey,
    dependencies: Object.freeze([
      ...blockProviders.map(provider => provider.key),
      entityProviderKey,
      relationProviderKey,
      groupBodyAllocationProviderKey,
      flexLayoutProvider.key,
      surfaceProvider.key,
    ]),
    params: options,
    makeDefinition: makeGroupDefinition,
  });

/** 使用内置注册表的默认 Group 依赖提供者 */
export const groupProvider = createGroupProvider();
