import type { CompositeDefinition, CompositeCoreProviderKey, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { ellipticCapsuleShapeProvider, hexagonShapeProvider } from '@retikz/extension';

import type { GraphDefinitionOptions } from '../../contract';
import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraphDefinitionOptions, resolveGraphRuntimeOptions } from '../../providers';
import { resolveEntity, resolveEntityAppearance } from '../../resolve';
import type { IRGraphEntity } from '../../schemas';
import { EntitySchema } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import { lowerEntity } from './lower';

/**
 * 基于已解析的 Graph 注册表创建 Entity 复合组件定义
 *
 * @param options 已校验的 Graph 扩展注册表集合
 * @returns 可供 Core 编译消费的 Entity 复合组件定义
 */
export const createEntityDefinitionFromOptions = (
  options: GraphDefinitionRegistries,
): CompositeDefinition<IRGraphEntity, typeof GRAPH_NAMESPACE, typeof GraphType.Entity> =>
  defineComposite({
    namespace: GRAPH_NAMESPACE,
    type: GraphType.Entity,
    schema: EntitySchema,
    compile: (source, context) => {
      const entity = resolveEntity(source, options);
      const appearance = resolveEntityAppearance(entity, { ...options, theme: context.theme });
      return { children: [lowerEntity(entity, appearance)] };
    },
  });

/**
 * 创建使用指定扩展配置的 Entity 复合组件定义
 *
 * @param options 自定义实体角色、子类型、谓词与主题配置，默认仅包含内置定义
 * @returns Entity 复合组件定义
 * @throws {RetikzGraphError} 扩展配置存在重复、缺失引用或约束冲突时抛出
 */
export const createEntityDefinition = (
  options: GraphDefinitionOptions = {},
): CompositeDefinition<IRGraphEntity, typeof GRAPH_NAMESPACE, typeof GraphType.Entity> =>
  createEntityDefinitionFromOptions(resolveGraphDefinitionOptions(options));

/** 使用内置注册表的默认 Entity 复合组件定义 */
export const entityDefinition = createEntityDefinition();

/** Entity 复合组件提供者的唯一标识键 */
export const entityProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Entity,
});

/** 合并多处贡献的扩展配置并生成单次编译共享的 Entity 定义 */
const makeEntityDefinition: CoreDependencyProvider<GraphDefinitionOptions>['makeDefinition'] = contributions =>
  createEntityDefinitionFromOptions(resolveGraphRuntimeOptions(contributions));

/**
 * 创建携带指定扩展配置的 Entity 依赖提供者
 *
 * @param options 当前提供者贡献的 Graph 扩展配置，默认为空对象
 * @returns 声明了所需内置形状依赖的 Entity 提供者
 */
export const createEntityProvider = (
  options: GraphDefinitionOptions = {},
): CoreDependencyProvider<GraphDefinitionOptions> =>
  Object.freeze({
    key: entityProviderKey,
    dependencies: Object.freeze([hexagonShapeProvider.key, ellipticCapsuleShapeProvider.key]),
    params: options,
    makeDefinition: makeEntityDefinition,
  });

/** 使用内置注册表的默认 Entity 依赖提供者 */
export const entityProvider = createEntityProvider();
