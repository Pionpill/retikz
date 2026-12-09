import type { TextPrimitive } from '@retikz/core';

/** 从默认度量的单行 alphabetic 基线还原行盒中心。 */
export const fallbackLineCenterY = (text: TextPrimitive): number => text.y - 0.3 * text.fontSize;
