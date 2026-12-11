import type { TextPrimitive } from '@retikz/core';

/**
 * 计算多行文本块首行相对锚点的纵向偏移（SVG `tspan` 与 Canvas 共享口径）
 * @description 以 `text.lines.length` 为行数，`middle` 返回 `-(行数 - 1) / 2 * lineHeight`（向上偏移），`bottom` 返回 `-(行数 - 1) * lineHeight`，`top` 与 `alphabetic` 返回 `0`
 * @param text 包含基线、行高与行数的文本图元信息
 * @returns 首行相对锚点的纵向偏移量
 */
export const firstLineDy = (
  text: Pick<TextPrimitive, 'baseline' | 'lineHeight'> & { lines: { length: number } },
): number => {
  const n = text.lines.length;
  if (text.baseline === 'middle') return (-(n - 1) / 2) * text.lineHeight;
  if (text.baseline === 'bottom') return -(n - 1) * text.lineHeight;

  return 0;
};
