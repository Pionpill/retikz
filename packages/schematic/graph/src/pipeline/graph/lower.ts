import type { IRScope } from '@retikz/core';

import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraph } from '../../resolve';
import type { IRGraph } from '../../schemas';

/**
 * 从 Graph 根 IR 中提取透传给 Core Scope 的属性，剔除 Graph 专属上下文字段与复合组件标识
 *
 * @param source Graph 根 IR
 * @returns 可直接用于构造 Core Scope 的属性对象
 */
export const graphScopeProps = (source: IRGraph): Omit<IRScope, 'type' | 'children'> => {
  const {
    namespace: _namespace,
    type: _type,
    defaultGraph: _defaultGraph,
    graphRules: _graphRules,
    children: _children,
    ...scope
  } = source;
  void _namespace;
  void _type;
  void _defaultGraph;
  void _graphRules;
  void _children;

  return scope;
};

/**
 * 将 Graph 根 IR 投影并下沉为保留完整作用域语义的 Core Scope
 *
 * @param source Graph 根 IR
 * @param options 已校验的 Graph 扩展注册表集合
 * @returns 对应的 Core Scope IR
 */
export const lowerGraph = (source: IRGraph, options: GraphDefinitionRegistries): IRScope => ({
  type: 'scope',
  ...graphScopeProps(source),
  children: resolveGraph(source, options),
});
