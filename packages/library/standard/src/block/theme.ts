import type { IRChild } from '@retikz/core';
import type { IRFlexLayout } from '@retikz/layout/compose';

import type { IRSurface } from '../presentation';

export const DEFAULT_BLOCK_COLOR = '#2563eb';

export const blockAffixAppearance = (color: string) => ({
  cornerRadius: 8,
  background: { fill: color, opacity: { fill: 0.12 } },
  defaults: { node: { style: { font: { size: 14 }, textColor: color, stroke: 'none' } } },
});

/** Bind unclaimed header slots in the composed drawing; nested blocks have already bound their slots. */
export function bindBlockColor(child: IRChild, color: string): IRChild {
  if (!('namespace' in child)) {
    return child.type === 'scope'
      ? { ...child, children: child.children.map(item => bindBlockColor(item, color)) }
      : child;
  }
  if (child.namespace === 'standard' && child.type === 'surface') {
    const { meta, ...surface } = child as IRSurface;
    const content = bindBlockColor(surface.child, color);
    if (meta?.blockHeaderAffix === true) return { ...surface, ...blockAffixAppearance(color), child: content };
    return { ...child, child: content };
  }
  if (child.namespace === 'layout' && child.type === 'flexLayout') {
    const layout = child as IRFlexLayout;
    return {
      ...child,
      children: layout.children?.map(item => ({ ...item, child: bindBlockColor(item.child, color) })),
    };
  }
  return child;
}
