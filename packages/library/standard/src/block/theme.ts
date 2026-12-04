export const DEFAULT_BLOCK_COLOR = '#2563eb';

export const blockAffixAppearance = (color: string) => ({
  cornerRadius: 8,
  background: { fill: color, opacity: { fill: 0.12 } },
  defaults: { node: { style: { font: { size: 14 }, textColor: color, stroke: 'none' } } },
});
