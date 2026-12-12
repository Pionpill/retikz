import { describe, expect, it } from 'vitest';

import { FlexLayoutWrap, LayoutAlignment, LayoutAlignmentWithBaseline, LayoutDistribution } from '../../src';
import { resolveSpaceDistribution } from '../../src/_layout/distribution';
import {
  formFlexLines,
  resolveFlexItemCrossSlotStart,
  resolveFlexLineCrossMetrics,
  resolveFlexLineDistribution,
  resolveFlexLineMainProfile,
  resolveFlexLineMainSizes,
  resolveFlexLinesCrossProfile,
  resolveFlexLinesMainProfile,
} from '../../src/flex/engine';

const mainItem = (
  key: string,
  base: number,
  options: Partial<{
    min: number;
    max: number;
    grow: number;
    shrink: number;
    marginStart: number;
    marginEnd: number;
  }> = {},
) => ({
  key,
  sourceIndex: Number(key.replace(/\D/g, '')),
  flexBaseSlot: base,
  min: options.min ?? 0,
  ...(options.max === undefined ? {} : { max: options.max }),
  grow: options.grow ?? 0,
  shrink: options.shrink ?? 1,
  marginStart: options.marginStart ?? 0,
  marginEnd: options.marginEnd ?? 0,
});

describe('共享 Flex 引擎', () => {
  it('解决带有边距和间隙的最小和自然的主轮廓', () => {
    const items = [
      mainItem('item-0', 20, { min: 10, marginStart: 2, marginEnd: 3 }),
      mainItem('item-1', 10, { min: 15, marginStart: 1, marginEnd: 2 }),
    ] as const;

    expect(resolveFlexLineMainProfile(items, [0, 1], 5)).toEqual({ minimum: 38, natural: 48 });
  });

  it('聚合具有最大主线和间隙交叉范围的缠绕线型材', () => {
    const lines = [
      { minimum: 10, natural: 20 },
      { minimum: 30, natural: 25 },
    ] as const;

    expect(resolveFlexLinesMainProfile(lines)).toEqual({ minimum: 30, natural: 25 });
    expect(resolveFlexLinesCrossProfile(lines, 5)).toEqual({ minimum: 45, natural: 50 });
  });

  it('按显式顺序形成行且不创建超大的空行', () => {
    const items = [mainItem('item-0', 80), mainItem('item-1', 30), mainItem('item-2', 30)] as const;

    expect(formFlexLines(items, { wrap: FlexLayoutWrap.Wrap, availableMainSize: 60, gap: 5 })).toEqual([[0], [1], [2]]);
    expect(formFlexLines(items, { wrap: FlexLayoutWrap.NoWrap, availableMainSize: 60, gap: 5 })).toEqual([[0, 1, 2]]);
    expect(formFlexLines(items, { wrap: FlexLayoutWrap.Wrap, gap: 5 })).toEqual([[0, 1, 2]]);

    const fittingItems = [mainItem('item-0', 20), mainItem('item-1', 20), mainItem('item-2', 20)] as const;

    expect(formFlexLines(fittingItems, { wrap: FlexLayoutWrap.Wrap, availableMainSize: 45, gap: 5 })).toEqual([
      [0, 1],
      [2],
    ]);
    expect(fittingItems.map(item => item.sourceIndex)).toEqual([0, 1, 2]);
  });

  it('使用相同的数字契约解决增长、收缩、最大和剩余空间', () => {
    expect(
      resolveFlexLineMainSizes(
        [mainItem('item-0', 20, { grow: 1, max: 30 }), mainItem('item-1', 20, { grow: 3 })],
        100,
        0,
      ),
    ).toEqual({ values: [30, 70], remaining: 0 });
    expect(
      resolveFlexLineMainSizes(
        [mainItem('item-0', 40, { min: 30, shrink: 1 }), mainItem('item-1', 40, { shrink: 1 })],
        40,
        0,
      ),
    ).toEqual({ values: [30, 10], remaining: 0 });
    expect(
      resolveFlexLineMainSizes([mainItem('item-0', 10, { shrink: 0 }), mainItem('item-1', 10, { shrink: 0 })], 40, 0),
    ).toEqual({ values: [10, 10], remaining: 20 });
  });

  it('解决分配问题，而无需为负剩余空间发明 space-* 间隙', () => {
    expect(resolveSpaceDistribution(LayoutDistribution.Center, 20, 2)).toEqual({ leading: 10, between: 0 });
    expect(resolveSpaceDistribution(LayoutDistribution.SpaceBetween, 20, 2)).toEqual({ leading: 0, between: 20 });
    expect(resolveSpaceDistribution(LayoutDistribution.SpaceAround, 20, 2)).toEqual({ leading: 5, between: 10 });
    expect(resolveSpaceDistribution(LayoutDistribution.SpaceEvenly, 20, 2)).toEqual({
      leading: 20 / 3,
      between: 20 / 3,
    });
    expect(resolveSpaceDistribution(LayoutDistribution.Start, -20, 2)).toEqual({ leading: 0, between: 0 });
    expect(resolveSpaceDistribution(LayoutDistribution.End, -20, 2)).toEqual({ leading: -20, between: 0 });
    expect(resolveSpaceDistribution(LayoutDistribution.Center, -20, 2)).toEqual({ leading: -10, between: 0 });
    expect(resolveSpaceDistribution(LayoutDistribution.SpaceBetween, -20, 2)).toEqual({
      leading: 0,
      between: 0,
    });
  });

  it('在剩余空间结果中保留边距和间隙溢出', () => {
    const items = [
      mainItem('item-0', 10, { min: 10, marginStart: 20, marginEnd: 20 }),
      mainItem('item-1', 10, { min: 10, marginStart: 10, marginEnd: 10 }),
    ] as const;

    expect(resolveFlexLineMainSizes(items, 40, 5)).toEqual({ values: [10, 10], remaining: -45 });
  });

  it('根据仅贡献输入计算跨线大小和基线目标', () => {
    const metrics = resolveFlexLineCrossMetrics([
      {
        slotSize: 10,
        marginStart: 2,
        marginEnd: 3,
        alignment: LayoutAlignmentWithBaseline.FirstBaseline,
        firstBaselineOffset: 6,
      },
      {
        slotSize: 8,
        marginStart: 1,
        marginEnd: 1,
        alignment: LayoutAlignment.Start,
      },
    ]);

    expect(metrics).toEqual({ size: 15, firstTarget: 8 });
  });

  it('放置十字槽，起始、中心、结束和基线对齐', () => {
    const line = { crossStart: 10, finalCrossSize: 30, firstTarget: 18, lastTarget: 32 } as const;

    expect(resolveFlexItemCrossSlotStart(line, 8, { start: 2, end: 3 }, LayoutAlignment.Start, 0)).toBe(12);
    expect(resolveFlexItemCrossSlotStart(line, 8, { start: 2, end: 3 }, LayoutAlignment.Center, 0)).toBe(20.5);
    expect(resolveFlexItemCrossSlotStart(line, 8, { start: 2, end: 3 }, LayoutAlignment.End, 0)).toBe(29);
    expect(
      resolveFlexItemCrossSlotStart(line, 8, { start: 2, end: 3 }, LayoutAlignmentWithBaseline.FirstBaseline, 4),
    ).toBe(24);
    expect(
      resolveFlexItemCrossSlotStart(line, 8, { start: 2, end: 3 }, LayoutAlignmentWithBaseline.LastBaseline, 6),
    ).toBe(36);
  });

  it('以拉伸方式分布交叉线并保持起始顺序稳定', () => {
    expect(resolveFlexLineDistribution(LayoutDistribution.Stretch, 10, 2)).toEqual({
      leading: 0,
      between: 0,
      stretch: 5,
    });
    expect(resolveFlexLineDistribution(LayoutDistribution.SpaceAround, 10, 2)).toEqual({
      leading: 2.5,
      between: 5,
      stretch: 0,
    });
  });
});
