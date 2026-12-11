import { BuiltinLayoutAlignmentGuideName, LayoutAlignmentGuideDimension } from '@retikz/core';

import type { LayoutAxisSpan } from '../_layout';
import { LayoutAlignment, compensatedLayoutSum, structuralGuideOffsetOf } from '../_layout';
import type { PlacedGridItem } from './layout-state';
import type { IRGridTrack } from './schema';

/** 单行结构尺寸与 first/last baseline target */
type GridRowMetrics = {
  /** 满足行内尺寸及基线约束的行高 */
  size: number;
  /** 首基线目标相对行起始边的偏移 */
  firstTarget?: number;
  /** 末基线目标相对行起始边的偏移 */
  lastTarget?: number;
};

/** 为隐式 extent 补齐 authored track 定义 */
export const materializeGridTracks = (
  explicit: ReadonlyArray<IRGridTrack>,
  implicit: IRGridTrack,
  count: number,
): Array<IRGridTrack> => Array.from({ length: count }, (_, index) => explicit[index] ?? implicit);

/** 把已求解 track size 与分布间距转换为物理坐标 */
export const positionGridTracks = (
  start: number,
  sizes: ReadonlyArray<number>,
  leading: number,
  between: number,
): Array<LayoutAxisSpan> => {
  let cursor = start + leading;
  return sizes.map(size => {
    const positioned = { start: cursor, size };
    cursor += size + between;
    return positioned;
  });
};

/** 读取一个连续 track span 覆盖的完整物理区间 */
export const gridSpanRange = (tracks: ReadonlyArray<LayoutAxisSpan>, start: number, span: number): LayoutAxisSpan => {
  const first = tracks[start];
  const last = tracks[start + span - 1];

  return { start: first.start, size: last.start + last.size - first.start };
};

/** 求解 single-row items 的结构高度与 baseline targets */
export const resolveGridRowMetrics = (
  participants: ReadonlyArray<Pick<PlacedGridItem, 'alignment' | 'margin' | 'result'>>,
): GridRowMetrics => {
  let ordinary = 0;
  let firstAscent = 0;
  let firstDescent = 0;
  let lastAscent = 0;
  let lastDescent = 0;
  let hasFirst = false;
  let hasLast = false;

  for (const participant of participants) {
    const slotHeight = participant.result.slotSize.height;
    ordinary = Math.max(
      ordinary,
      compensatedLayoutSum([participant.margin.top, slotHeight, participant.margin.bottom]),
    );
    if (participant.alignment === LayoutAlignment.FirstBaseline) {
      const guide = structuralGuideOffsetOf(
        participant.result,
        LayoutAlignmentGuideDimension.Y,
        BuiltinLayoutAlignmentGuideName.FirstBaseline,
      );
      firstAscent = Math.max(firstAscent, participant.margin.top + guide.offset);
      firstDescent = Math.max(firstDescent, slotHeight - guide.offset + participant.margin.bottom);
      hasFirst = true;
    }

    if (participant.alignment === LayoutAlignment.LastBaseline) {
      const guide = structuralGuideOffsetOf(
        participant.result,
        LayoutAlignmentGuideDimension.Y,
        BuiltinLayoutAlignmentGuideName.LastBaseline,
      );
      lastAscent = Math.max(lastAscent, participant.margin.top + guide.offset);
      lastDescent = Math.max(lastDescent, slotHeight - guide.offset + participant.margin.bottom);
      hasLast = true;
    }
  }

  const size = Math.max(ordinary, firstAscent + firstDescent, lastAscent + lastDescent);

  return {
    size,
    ...(hasFirst ? { firstTarget: firstAscent } : {}),
    ...(hasLast ? { lastTarget: size - lastDescent } : {}),
  };
};
