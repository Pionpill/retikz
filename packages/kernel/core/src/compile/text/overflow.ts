import type { TextContentLine, TextFont } from '../../contract';
import { resolveTextMetrics } from '../../resolve';
import { ASCENT_FACTOR, DESCENT_FACTOR } from './helpers';
import type {
  CompiledTextBlockLayout,
  CompiledTextLineLayout,
  InlinePiece,
  TextBlockLayoutOptions,
  TextLayoutContext,
} from './types';

/** 最终前缀的行槽只由实际可见的文字与公式决定。 */
const measureVisiblePieces = (
  pieces: Array<InlinePiece>,
  width: number,
  context: TextLayoutContext,
): CompiledTextLineLayout => {
  let ascent = 0;
  let descent = 0;
  const visible = pieces.map(piece => {
    if (piece.kind === 'math') {
      ascent = Math.max(ascent, piece.height - piece.depth);
      descent = Math.max(descent, piece.depth);
      return piece;
    }
    const metrics = resolveTextMetrics(context.measureText(piece.text, piece.font));
    ascent = Math.max(ascent, metrics.ascent);
    descent = Math.max(descent, metrics.descent);
    return { ...piece, measuredHeight: metrics.height };
  });
  return { width, pieces: visible, ascent, descent };
};

/** 在字素与公式边界上寻找最终排版仍能容纳的最长前缀。 */
const fitPrefix = (
  layout: CompiledTextLineLayout,
  source: TextContentLine,
  budget: number,
  marker: string,
  context: TextLayoutContext,
  segmenter: Intl.Segmenter,
): CompiledTextLineLayout => {
  const lineFont = source.style?.font;
  const font: TextFont = {
    size: lineFont?.size ?? context.font.size,
    family: lineFont?.family ?? context.font.family,
    weight: lineFont?.weight ?? context.font.weight,
    style: lineFont?.style ?? context.font.style,
  };
  const markerWidth = marker ? resolveTextMetrics(context.measureText(marker, font)).width : 0;
  // ⚡零预算不可能容纳可见字素或标记，直接返回空行槽避免逐字素回扫
  if (budget <= 0)
    return { width: 0, ascent: font.size * ASCENT_FACTOR, descent: font.size * DESCENT_FACTOR, pieces: [] };
  const text = layout.pieces.map(piece => (piece.kind === 'math' ? '\u0000' : piece.text)).join('');
  // 从最长边界向前寻找：字距或宿主测量可能导致前缀宽度不单调。
  // piece.x 是其完整前缀宽度；每个候选只需重新测量最后一个文字片段。
  const ends = Array.from(segmenter.segment(text), entry => entry.index + entry.segment.length);
  let slot = layout.pieces.length - 1;
  let endOfPiece = text.length;
  const lineStyle = source.style;
  for (let index = ends.length - 1; index >= 0; index--) {
    const end = ends[index];
    let piece = layout.pieces[slot];
    let length = piece.kind === 'text' ? piece.text.length : 1;
    while (end <= endOfPiece - length) {
      endOfPiece -= length;
      piece = layout.pieces[--slot];
      length = piece.kind === 'text' ? piece.text.length : 1;
    }
    let suffix = marker;
    let tail: string | undefined;
    let tailWidth = piece.width;
    if (piece.kind === 'text') {
      tail = piece.text.slice(0, end - (endOfPiece - length));
      const style = source.segments[piece.segmentIndex];
      if (
        marker &&
        style.fill === lineStyle?.fill &&
        style.opacity === lineStyle?.opacity &&
        piece.font.size === font.size &&
        piece.font.family === font.family &&
        piece.font.weight === font.weight &&
        piece.font.style === font.style
      ) {
        tail += marker;
        suffix = '';
      }
      if (tail !== piece.text) tailWidth = resolveTextMetrics(context.measureText(tail, piece.font)).width;
    }
    const width = piece.x + tailWidth + (suffix ? markerWidth : 0);
    if (width > budget) continue;
    const pieces = layout.pieces.slice(0, slot);
    pieces.push(piece.kind === 'text' ? { ...piece, text: tail ?? piece.text, width: tailWidth } : piece);
    if (suffix)
      pieces.push({
        kind: 'text',
        segmentIndex: source.segments.length,
        text: marker,
        font,
        width: markerWidth,
        x: piece.x + tailWidth,
        measuredHeight: 0,
      });
    return measureVisiblePieces(pieces, width, context);
  }
  if (marker && markerWidth <= budget)
    return measureVisiblePieces(
      [
        {
          kind: 'text',
          segmentIndex: source.segments.length,
          text: marker,
          font,
          width: markerWidth,
          x: 0,
          measuredHeight: 0,
        },
      ],
      markerWidth,
      context,
    );
  return { width: 0, ascent: font.size * ASCENT_FACTOR, descent: font.size * DESCENT_FACTOR, pieces: [] };
};

/** 以可见行及其行槽重建文本块；隐藏行不改变可见包络。 */
export const applyTextOverflow = (
  block: CompiledTextBlockLayout,
  source: ReadonlyArray<TextContentLine>,
  options: TextBlockLayoutOptions,
  context: TextLayoutContext,
): CompiledTextBlockLayout => {
  const policy = options.textOverflow;
  if (!policy) return block;
  const count = Math.min(block.lines.length, policy.maxLines ?? Infinity);
  const budget = options.maxTextWidth ?? Infinity;
  if (count === block.lines.length && block.width <= budget) return block;
  const result: CompiledTextBlockLayout = { lines: [], width: 0, height: 0 };
  let segmenter: Intl.Segmenter | undefined;
  for (let index = 0; index < count; index++) {
    const { sourceLineIndex, lineLayout: original } = block.lines[index];
    let lineLayout = original;
    const cropped = original.width > budget;
    if (policy.mode === 'clip' && cropped) {
      lineLayout = {
        ...original,
        width: budget,
        clipHeight: Math.max(options.lineHeight, original.ascent + original.descent),
      };
    } else if (cropped || (policy.mode === 'ellipsis' && index === count - 1 && count < block.lines.length)) {
      segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      lineLayout = fitPrefix(
        original,
        source[sourceLineIndex],
        budget,
        policy.mode === 'ellipsis' ? '…' : '',
        context,
        segmenter,
      );
    }
    const slot = Math.max(options.lineHeight, lineLayout.ascent + lineLayout.descent);
    result.lines.push({
      sourceLineIndex,
      lineLayout,
      baselineOffset: result.height + (slot + lineLayout.ascent - lineLayout.descent) / 2,
    });
    result.height += slot;
    result.width = Math.max(result.width, lineLayout.width);
  }
  return result;
};
