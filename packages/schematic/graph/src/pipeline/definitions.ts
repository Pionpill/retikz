import type { AnyCompositeDefinition, AnyCoreDependencyProvider } from '@retikz/core';
import { flexLayoutDefinition, gridLayoutDefinition } from '@retikz/layout';
import { blockDefinitions } from '@retikz/standard/block';
import { surfaceDefinition } from '@retikz/standard/presentation';

import type { GraphDefinitionOptions } from '../contract';
import { resolveGraphDefinitionOptions } from '../providers';
import { createBaseGraphProviders } from './base-providers';
import { createEntityDefinitionFromOptions } from './entity/composite';
import { createGraphDefinitionFromOptions } from './graph/composite';
import { groupBodyAllocationDefinition } from './group';
import { createGroupDefinitionFromOptions } from './group/composite';
import { createRelationDefinitionFromOptions } from './relation/composite';

/**
 * 创建 Graph 家族所需的完整复合组件定义列表，供 Core 编译选项直接注册
 *
 * @param options 自定义语义与主题扩展定义；省略时仅使用内置定义，调用时立即校验注册表一致性
 * @returns 包含 Graph、Group、Entity、Relation 及其布局与外框依赖的复合组件定义数组
 * @throws {RetikzGraphError} 扩展定义重复、引用未注册或方向约束冲突时抛出对应错误码
 */
export const createGraphDefinitions = (options: GraphDefinitionOptions = {}): Array<AnyCompositeDefinition> => {
  const resolved = resolveGraphDefinitionOptions(options);
  return [
    createGraphDefinitionFromOptions(resolved),
    createGroupDefinitionFromOptions(resolved),
    groupBodyAllocationDefinition,
    ...blockDefinitions,
    gridLayoutDefinition,
    createEntityDefinitionFromOptions(resolved),
    createRelationDefinitionFromOptions(resolved),
    flexLayoutDefinition,
    surfaceDefinition,
  ];
};

/**
 * 创建 Graph 家族所需的完整 Core 依赖提供者集合，供宿主在依赖装配阶段统一合并
 *
 * @param options 自定义语义与主题扩展定义；省略时复用内置默认集合，注册校验延迟至装配阶段执行
 * @returns 只读依赖提供者列表，包含 Graph 元素及其所需的布局、外框、形状与箭头能力
 */
export const createGraphProviders = (options?: GraphDefinitionOptions): ReadonlyArray<AnyCoreDependencyProvider> =>
  createBaseGraphProviders(options);
