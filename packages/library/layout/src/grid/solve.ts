import { BuiltinLayoutAlignmentGuideName, LayoutAlignmentGuideDimension } from '@retikz/core';

import type { LayoutAxisSpan } from '../_layout';
import { LayoutAlignmentWithBaseline, compensatedLayoutSum, structuralGuideOffsetOf } from '../_layout';
import type { PlacedGridItem } from './layout-state';
import type { IRGridTrack } from './schema';

/** 单行网格轨道的求解行高及首末基线对齐目标 */
type GridRowMetrics = {
  /** 同时满足普通子项高度与基线对齐需求的行高 */
  size: number;
  /** 首基线对齐目标相对行起始边的垂直偏移 */
  firstTarget?: number;
  /** 末基线对齐目标相对行起始边的垂直偏移 */
  lastTarget?: number;
};

/**
 * 按最终轨道数量生成完整的轨道定义列表，超出显式声明范围的轨道使用隐式轨道定义补齐
 * @param explicit 容器显式声明的轨道定义列表
 * @param implicit 自动扩展轨道所使用的隐式轨道定义
 * @param count 最终需要的轨道总数量
 * @returns 长度为 `count` 的完整轨道定义数组
 */
export const materializeGridTracks = (
  explicit: ReadonlyArray<IRGridTrack>,
  implicit: IRGridTrack,
  count: number,
): Array<IRGridTrack> => Array.from({ length: count }, (_, index) => explicit[index] ?? implicit);

/**
 * 根据起始坐标、各轨道最终尺寸与分布间距计算每条轨道的物理区间
 * @param start 轨道组所在内容区域的起始坐标
 * @param sizes 按顺序排列的各轨道最终尺寸
 * @param leading 第一条轨道之前的起始留白
 * @param between 相邻两条轨道之间的总间距（含固定间距与分布留白）
 * @returns 按顺序排列的轨道起始坐标与尺寸区间列表
 */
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

/**
 * 计算连续多条轨道（含其间间距）共同覆盖的完整物理区间
 * @param tracks 已定位的轨道物理区间列表
 * @param start 起始轨道的零基索引
 * @param span 跨越的连续轨道数量（正整数）
 * @returns 从首条轨道起点到末条轨道终点的合并物理区间
 */
export const gridSpanRange = (tracks: ReadonlyArray<LayoutAxisSpan>, start: number, span: number): LayoutAxisSpan => {
  const first = tracks[start];
  const last = tracks[start + span - 1];

  return { start: first.start, size: last.start + last.size - first.start };
};

/**
 * 根据单行跨度子项的测量结果计算行高及首末基线对齐目标位置
 * @description 综合行内所有子项的槽位高度与外边距，以及参与首基线、末基线对齐子项的基线上下伸展距离，得出最终行高
 * @param participants 同一行中所有单行跨度子项的对齐方式、外边距与测量结果
 * @returns 包含行高及可选首末基线偏移量的行度量结果
 */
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
    if (participant.alignment === LayoutAlignmentWithBaseline.FirstBaseline) {
      const guide = structuralGuideOffsetOf(
        participant.result,
        LayoutAlignmentGuideDimension.Y,
        BuiltinLayoutAlignmentGuideName.FirstBaseline,
      );
      firstAscent = Math.max(firstAscent, participant.margin.top + guide.offset);
      firstDescent = Math.max(firstDescent, slotHeight - guide.offset + participant.margin.bottom);
      hasFirst = true;
    }

    if (participant.alignment === LayoutAlignmentWithBaseline.LastBaseline) {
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
