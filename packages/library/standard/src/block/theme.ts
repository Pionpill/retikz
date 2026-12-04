export const DEFAULT_BLOCK_COLOR = '#2563eb';

export const blockAffixAppearance = (color: string, slot: 'prefix' | 'suffix') => ({
  cornerRadius: slot === 'suffix' ? 4 : 8,
  background: { fill: color, opacity: { fill: 0.12 } },
  defaults: {
    node: {
      ...(slot === 'suffix' ? { layout: { padding: { top: 2, right: 4, bottom: 2, left: 4 } } } : {}),
      style: { font: { size: slot === 'suffix' ? 12 : 14 }, textColor: color, stroke: 'none' },
    },
  },
});
