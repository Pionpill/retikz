import type { IRScopeProps, CompositeCompileContext } from '@retikz/core';
import { intrinsicLayoutProposal, requiredLayoutProbe } from '@retikz/layout';

import type { CanonicalCollectionIndex } from './resolve';

/**
 * 测量指定序号位置的集合索引标签自然尺寸
 * @description 当该位置对应的标签文本为空字符串时返回 `undefined`，保留槽位但不渲染文本节点
 * @param options 已启用并规范化的集合索引配置
 * @param index 从 `0` 开始的单元格序号
 * @param scope 供索引文本测量继承的父级作用域配置
 * @param context 复合组件编译上下文
 * @returns 索引文本的自然布局探测结果；文本为空字符串时返回 `undefined`
 */
export const measureCollectionIndex = (
  options: Exclude<CanonicalCollectionIndex, false>,
  index: number,
  scope: IRScopeProps,
  context: CompositeCompileContext,
) => {
  const text = options.labels === undefined ? String(options.start + index) : options.labels[index];
  if (text === '') return undefined;

  return requiredLayoutProbe(
    context.withScope(scope),
    {
      type: 'node',
      position: [0, 0],
      text,
      style: { fill: 'none', stroke: 'none', ...options.style },
      layout: { padding: 0, margin: 0 },
    },
    intrinsicLayoutProposal('natural'),
  );
};
