import type { LayoutChildResult } from '@retikz/core';
import type { LayoutRect } from '@retikz/layout';
import { positionedLayoutSlotOf, unionLayoutArtifactRects } from '@retikz/layout';

import { RetikzStandardError, RetikzStandardErrorCode } from '../../../_shared/errors';
import { LegendDirection } from '../constants';
import type { CanonicalLegendRampContent } from '../resolve';

/** 已完成自然尺寸测量的连续图例刻度 */
type MeasuredLegendRampTick = Readonly<{
  /** 刻度在图例内的唯一标识 */
  key: string;
  /** 刻度在原始刻度数组中的零基索引 */
  sourceIndex: number;
  /** 刻度沿连续样本主轴的归一化位置，范围在 0 到 1 之间 */
  offset: number;
  /** 刻度标签在自然尺寸提案下的测量结果 */
  label?: LayoutChildResult;
}>;

/** 连续图例单个刻度的局部锚点与标签槽位 */
type LegendRampTickStructure = Readonly<{
  /** 刻度在图例内的唯一标识 */
  key: string;
  /** 刻度在原始刻度数组中的零基索引 */
  sourceIndex: number;
  /** 刻度对应在连续样本边缘上的坐标锚点 */
  anchor: Readonly<{
    /** 锚点在图例正文局部坐标系中的横坐标 */
    x: number;
    /** 锚点在图例正文局部坐标系中的纵坐标 */
    y: number;
  }>;
  /** 刻度标签的布局槽位，未声明标签时为 `null` */
  labelSlot: LayoutRect | null;
}>;

/** 连续图例正文在局部坐标系中的样本与刻度布局结构 */
type LegendRampStructure = Readonly<{
  /** 连续样本与所有刻度标签共同构成的整体包围矩形 */
  bounds: LayoutRect;
  /** 连续样本的布局槽位 */
  sampleSlot: LayoutRect;
  /** 按原始声明顺序排列的刻度布局结构 */
  ticks: ReadonlyArray<LegendRampTickStructure>;
}>;

/** 按左上角坐标和宽高构造局部坐标系中的定位槽位矩形 */
const positionedSlot = (x: number, y: number, width: number, height: number): LayoutRect =>
  positionedLayoutSlotOf({
    content: { x: 0, y: 0, width: 0, height: 0 },
    at: { x, y },
    anchor: { x: 0, y: 0 },
    offset: { x: 0, y: 0 },
    size: { width, height },
  });

/**
 * 根据连续样本与刻度标签的测量结果构建图例正文的局部布局结构
 * @description 水平排列时，刻度锚点位于样本下边缘，标签水平居中于对应锚点并置于样本下方；垂直排列时，刻度锚点位于样本右边缘，标签垂直居中于对应锚点并置于样本右侧。若端点处的刻度标签向负坐标方向伸出样本边界，整体槽位与锚点会统一平移，使正文整体包围矩形的左上角对齐原点
 * @param content 已补齐默认值的连续图例内容配置
 * @param sample 连续样本在自然尺寸提案下的测量结果
 * @param ticks 已完成标签测量的刻度列表，按声明顺序排列
 * @returns 左上角对齐原点的连续图例局部布局结构
 * @throws `RetikzStandardError` 当连续样本沿主轴方向的槽位尺寸小于或等于 0 时抛出
 */
export const createLegendRampStructure = (
  content: CanonicalLegendRampContent,
  sample: LayoutChildResult,
  ticks: ReadonlyArray<MeasuredLegendRampTick>,
): LegendRampStructure => {
  const sampleWidth = sample.slotSize.width;
  const sampleHeight = sample.slotSize.height;
  const mainSize = content.direction === LegendDirection.Horizontal ? sampleWidth : sampleHeight;
  if (mainSize <= 0) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.PipelineInvariant,
      message: 'Legend ramp sample main-axis slot must be greater than zero',
      details: { mainSize },
    });
  }

  const provisionalSample = positionedSlot(0, 0, sampleWidth, sampleHeight);
  const provisionalTicks = ticks.map((tick): LegendRampTickStructure => {
    const anchor =
      content.direction === LegendDirection.Horizontal
        ? Object.freeze({ x: tick.offset * sampleWidth, y: sampleHeight })
        : Object.freeze({ x: sampleWidth, y: tick.offset * sampleHeight });
    const labelSlot =
      tick.label === undefined
        ? null
        : content.direction === LegendDirection.Horizontal
          ? positionedSlot(
              anchor.x - tick.label.slotSize.width / 2,
              sampleHeight + content.sampleGap,
              tick.label.slotSize.width,
              tick.label.slotSize.height,
            )
          : positionedSlot(
              sampleWidth + content.sampleGap,
              anchor.y - tick.label.slotSize.height / 2,
              tick.label.slotSize.width,
              tick.label.slotSize.height,
            );

    return Object.freeze({ key: tick.key, sourceIndex: tick.sourceIndex, anchor, labelSlot });
  });

  const provisionalUnion = unionLayoutArtifactRects([
    provisionalSample,
    ...provisionalTicks.flatMap(tick => (tick.labelSlot === null ? [] : [tick.labelSlot])),
  ]);

  const translation = Object.freeze({ x: -provisionalUnion.x, y: -provisionalUnion.y });
  const translateRect = (rect: LayoutRect): LayoutRect =>
    Object.freeze({
      x: rect.x + translation.x,
      y: rect.y + translation.y,
      width: rect.width,
      height: rect.height,
    });

  const canonicalTicks = provisionalTicks.map(tick =>
    Object.freeze({
      ...tick,
      anchor: Object.freeze({ x: tick.anchor.x + translation.x, y: tick.anchor.y + translation.y }),
      labelSlot: tick.labelSlot === null ? null : translateRect(tick.labelSlot),
    }),
  );

  return Object.freeze({
    bounds: Object.freeze({ x: 0, y: 0, width: provisionalUnion.width, height: provisionalUnion.height }),
    sampleSlot: translateRect(provisionalSample),
    ticks: Object.freeze(canonicalTicks),
  });
};

/**
 * 将连续图例局部布局结构整体平移到指定的正文起点坐标
 * @param structure 待平移的连续图例局部布局结构
 * @param origin 目标正文区域左上角在图例坐标系中的偏移坐标
 * @returns 整体边界、样本槽位及各刻度锚点与标签槽位均已平移的新结构
 */
export const translateLegendRampStructure = (
  structure: LegendRampStructure,
  origin: Readonly<{ x: number; y: number }>,
): LegendRampStructure => {
  const translateRect = (rect: LayoutRect): LayoutRect =>
    Object.freeze({ x: rect.x + origin.x, y: rect.y + origin.y, width: rect.width, height: rect.height });
  return Object.freeze({
    bounds: translateRect(structure.bounds),
    sampleSlot: translateRect(structure.sampleSlot),
    ticks: Object.freeze(
      structure.ticks.map(tick =>
        Object.freeze({
          ...tick,
          anchor: Object.freeze({ x: tick.anchor.x + origin.x, y: tick.anchor.y + origin.y }),
          labelSlot: tick.labelSlot === null ? null : translateRect(tick.labelSlot),
        }),
      ),
    ),
  });
};
