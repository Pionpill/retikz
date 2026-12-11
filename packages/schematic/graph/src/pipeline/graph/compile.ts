import type { CompositeCompileContext, CompositeCompileResult } from '@retikz/core';

import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraph } from '../../resolve';
import type { IRGraph } from '../../schemas';
import { graphScopeProps } from './lower';

/**
 * 创建 Graph 复合组件的编译回调，将局部上下文投影后的子节点包装进单个 Core Scope
 *
 * @param options 已校验的 Graph 扩展注册表集合
 * @returns 供 `defineComposite` 使用的编译回调
 */
export const createCompileGraph =
  (options: GraphDefinitionRegistries) =>
  (source: IRGraph, context: CompositeCompileContext): CompositeCompileResult => ({
    children: [
      context.createScope(
        graphScopeProps(source),
        resolveGraph(source, options, context.withScope(source).theme).map((child, index) =>
          context.transferChild(child, [{ from: ['children', index], to: [] }]),
        ),
      ),
    ],
  });
