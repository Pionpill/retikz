import type { CompositeDefinition, CompositeCoreProviderKey, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import {
  diamondArrowProvider,
  openDiamondArrowProvider,
  squareArrowProvider,
  straightBarbArrowProvider,
} from '@retikz/extension';

import type { GraphDefinitionOptions } from '../../contract';
import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraphDefinitionOptions, resolveGraphRuntimeOptions } from '../../providers';
import { resolveRelationDrawing, resolveRelation } from '../../resolve';
import type { IRGraphRelation } from '../../schemas';
import { RelationSchema } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import { lowerRelation } from './lower';

/**
 * 基于已解析的 Graph 注册表创建 Relation 复合组件定义
 *
 * @param options 已校验的 Graph 扩展注册表集合
 * @returns 可供 Core 编译消费的 Relation 复合组件定义
 */
export const createRelationDefinitionFromOptions = (
  options: GraphDefinitionRegistries,
): CompositeDefinition<IRGraphRelation, typeof GRAPH_NAMESPACE, typeof GraphType.Relation> =>
  defineComposite({
    namespace: GRAPH_NAMESPACE,
    type: GraphType.Relation,
    schema: RelationSchema,
    compile: (source, context) => {
      const relation = resolveRelation(source, options);
      const { structure, appearance } = resolveRelationDrawing(relation, { ...options, theme: context.theme });

      return { children: [lowerRelation(relation, structure, appearance)] };
    },
  });

/**
 * 创建使用指定扩展配置的 Relation 复合组件定义
 *
 * @param options 自定义关系角色、子类型、谓词与主题配置，默认仅包含内置定义
 * @returns Relation 复合组件定义
 * @throws {RetikzGraphError} 扩展配置存在重复、缺失引用或约束冲突时抛出
 */
export const createRelationDefinition = (
  options: GraphDefinitionOptions = {},
): CompositeDefinition<IRGraphRelation, typeof GRAPH_NAMESPACE, typeof GraphType.Relation> =>
  createRelationDefinitionFromOptions(resolveGraphDefinitionOptions(options));

/** 使用内置注册表的默认 Relation 复合组件定义 */
export const relationDefinition = createRelationDefinition();

/** Relation 复合组件提供者的唯一标识键 */
export const relationProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Relation,
});

/** 合并多处贡献的扩展配置并生成单次编译共享的 Relation 定义 */
const makeRelationDefinition: CoreDependencyProvider<GraphDefinitionOptions>['makeDefinition'] = contributions =>
  createRelationDefinitionFromOptions(resolveGraphRuntimeOptions(contributions));

/**
 * 创建携带指定扩展配置的 Relation 依赖提供者
 *
 * @param options 当前提供者贡献的 Graph 扩展配置，默认为空对象
 * @returns 声明了所需内置箭头依赖的 Relation 提供者
 */
export const createRelationProvider = (
  options: GraphDefinitionOptions = {},
): CoreDependencyProvider<GraphDefinitionOptions> =>
  Object.freeze({
    key: relationProviderKey,
    dependencies: Object.freeze([
      straightBarbArrowProvider.key,
      squareArrowProvider.key,
      diamondArrowProvider.key,
      openDiamondArrowProvider.key,
    ]),
    params: options,
    makeDefinition: makeRelationDefinition,
  });

/** 使用内置注册表的默认 Relation 依赖提供者 */
export const relationProvider = createRelationProvider();
