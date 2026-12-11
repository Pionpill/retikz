import type { GroupPrimitive, TextContentLine, TextPrimitive } from '../../contract';
import { combineOpacity } from '../../resolve';
import { createCompileInvariantError } from '../_shared';
import type { ClipRegistry } from '../resource';
import { emitTexPrimitive } from './tex';
import type { CompiledTextBlockLayout, CompiledTextLineLayout, TextLinePaint } from './types';

/** 行高近似系数 */
const LINE_HEIGHT_FACTOR = 1.2;

/** 用当前外观绘制既有布局，不调用测量或公式降解服务 */
export const emitTextLine = (
  layout: CompiledTextLineLayout,
  paint: TextLinePaint,
  originX: number,
  baselineY: number,
  round: (value: number) => number,
  registerClipPath?: ClipRegistry['registerPath'],
): Array<TextPrimitive | GroupPrimitive> => {
  const primitives: Array<TextPrimitive | GroupPrimitive> = [];

  for (const piece of layout.pieces) {
    const segmentPaint =
      piece.segmentIndex === paint.segments.length ? (paint.lineStyle ?? {}) : paint.segments[piece.segmentIndex];
    if (piece.kind === 'text') {
      const textPrimitive: TextPrimitive = {
        type: 'text',
        x: round(originX + piece.x),
        y: round(baselineY),
        lines: [{ text: piece.text }],
        fontSize: piece.font.size,
        align: 'start',
        baseline: 'alphabetic',
        lineHeight: round(piece.font.size * LINE_HEIGHT_FACTOR),
        measuredWidth: round(piece.width),
        measuredHeight: round(piece.measuredHeight),
        fill: segmentPaint.fill ?? paint.color ?? 'currentColor',
      };
      if (piece.font.family !== undefined) textPrimitive.fontFamily = piece.font.family;
      if (piece.font.weight !== undefined) textPrimitive.fontWeight = piece.font.weight;
      if (piece.font.style !== undefined) textPrimitive.fontStyle = piece.font.style;
      const opacity = combineOpacity(segmentPaint.opacity, paint.opacity);
      if (opacity !== undefined) textPrimitive.opacity = opacity;
      primitives.push(textPrimitive);
    } else {
      primitives.push(
        emitTexPrimitive(
          piece,
          { color: segmentPaint.fill ?? paint.color, opacity: combineOpacity(segmentPaint.opacity, paint.opacity) },
          originX + piece.x,
          baselineY,
          round,
        ),
      );
    }
  }

  if (layout.clipHeight === undefined) return primitives;
  if (layout.width === 0) return [];
  if (!registerClipPath) throw createCompileInvariantError('Text clipping requires a clip registry.');
  const top = baselineY - (layout.clipHeight + layout.ascent - layout.descent) / 2;
  const x0 = round(originX);
  const y0 = round(top);
  const x1 = round(originX + layout.width);
  const y1 = round(top + layout.clipHeight);
  const clipRef = registerClipPath({
    fillRule: 'nonzero',
    commands: [
      { kind: 'move', to: [x0, y0] },
      { kind: 'line', to: [x1, y0] },
      { kind: 'line', to: [x1, y1] },
      { kind: 'line', to: [x0, y1] },
      { kind: 'close' },
    ],
  });
  return [{ type: 'group', clipRef, children: primitives }];
};

/** 使用已完成的物理行布局和当前文本外观绘制文本块 */
export const emitTextBlock = (
  layout: CompiledTextBlockLayout,
  paint: {
    /** 当前作者行及片段外观 */
    lines: ReadonlyArray<TextContentLine>;
    /** 块文字主色 */
    color?: string;
    /** 已合成宿主因子的块透明度 */
    opacity?: number;
    /** 块内行对齐方式 */
    textAlign: 'start' | 'middle' | 'end';
  },
  left: number,
  top: number,
  round: (value: number) => number,
  registerClipPath?: ClipRegistry['registerPath'],
): Array<TextPrimitive | GroupPrimitive> =>
  layout.lines.flatMap(({ lineLayout, sourceLineIndex, baselineOffset }) => {
    const offset =
      paint.textAlign === 'start' ? 0 : (layout.width - lineLayout.width) / (paint.textAlign === 'end' ? 1 : 2);
    const primitives = emitTextLine(
      lineLayout,
      {
        color: paint.color,
        opacity: paint.opacity,
        lineStyle: paint.lines[sourceLineIndex].style,
        segments: paint.lines[sourceLineIndex].segments,
      },
      left + offset,
      top + baselineOffset,
      round,
      registerClipPath,
    );
    // 单片段行直接使用块对齐，保持图元锚点与作者的行对齐一致
    if (primitives.length === 1 && primitives[0].type === 'text') {
      const primitive = primitives[0];
      primitive.align = paint.textAlign;
      primitive.x = round(
        left + (paint.textAlign === 'start' ? 0 : layout.width / (paint.textAlign === 'end' ? 1 : 2)),
      );
    }
    return primitives;
  });
