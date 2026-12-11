import type { CompositeCompileContext, CompositeCompileResult } from '@retikz/core';
import { requiredLayoutProbe } from '@retikz/layout';

import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGroup } from '../../resolve';
import type { IRGroup } from '../../schemas';
import { groupScopeProps, lowerGroupLabelHost, lowerGroupSurface } from './lower';

/**
 * 创建 Group 复合组件的编译回调，探测外框尺寸并组装外框与边界标签宿主
 *
 * @param options 已校验的 Graph 扩展注册表集合
 * @returns 供 `defineComposite` 使用的编译回调
 */
export const createCompileGroup =
  (options: GraphDefinitionRegistries) =>
  (source: IRGroup, context: CompositeCompileContext): CompositeCompileResult => {
    const group = resolveGroup(source, options, context.theme);
    context = context.withScope(source);
    const shellSurface = lowerGroupSurface(group);
    const bodyPath =
      source.caption === undefined
        ? ['child']
        : ['child', 'children', source.caption.side === 'bottom' ? 0 : 1, 'child'];
    const child = context.transferChild(
      shellSurface,
      group.children.map((_, index) => ({
        from: ['children', index],
        to: [...bodyPath, 'children', index],
      })),
    );
    const surface = requiredLayoutProbe(context, child, context.proposal);
    const { width, height } = surface.slotSize;
    const host = lowerGroupLabelHost(source, width, height);

    return {
      allocationBounds: { x: 0, y: 0, width, height },
      children: [
        context.createScope(groupScopeProps(source), [
          context.replay(surface),
          context.createScope(
            {
              defaults: { reset: ['node'] },
            },
            [host],
          ),
        ]),
      ],
    };
  };
