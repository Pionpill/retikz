import type { TextMeasurer } from '@retikz/core';

/** 当前生效的文本度量后端标识 */
export type TextMeasurerKind = 'canvas' | 'fallback';

/** 跨编译共享原生 Canvas 上下文；缺失原生绑定时降级为估算度量以保持 SVG 可用 */
const loadCanvasMeasurer = async (): Promise<TextMeasurer | undefined> => {
  try {
    const { createCanvas } = await import('@napi-rs/canvas');
    const context = createCanvas(1, 1).getContext('2d');

    return (text, font) => {
      if (font.size === 0) return { width: 0, height: 0, ascent: 0, descent: 0 };
      context.font = `${font.style ?? 'normal'} ${font.weight ?? 'normal'} ${font.size}px ${font.family ?? 'sans-serif'}`;
      const metrics = context.measureText(text);
      const ascent = Math.max(0, metrics.actualBoundingBoxAscent);
      const descent = Math.max(0, metrics.actualBoundingBoxDescent);
      return { width: metrics.width, height: ascent + descent || font.size * 1.2, ascent, descent };
    };
  } catch {
    return undefined;
  }
};

/** 基于 `@napi-rs/canvas` 的文本度量器；原生绑定不可用时为 `undefined` */
export const measureText = await loadCanvasMeasurer();

/** 实际生效的文本度量器类别 */
export const measurer: TextMeasurerKind = measureText ? 'canvas' : 'fallback';
