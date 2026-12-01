import type { IRScopeProps, CompositeCompileContext } from '@retikz/core';
import { intrinsicLayoutProposal, requiredLayoutProbe } from '@retikz/layout/compose';

import type { CanonicalCollectionIndex } from './resolve';

/** 测量一条索引文本，空标签保留位置但不创建绘图子项 */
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
