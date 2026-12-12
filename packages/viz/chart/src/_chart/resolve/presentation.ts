import type { IRNode } from '@retikz/core';
import type { IRFlexLayoutItem, IRFlexLayout } from '@retikz/layout';
import {
  createFlexLayout,
  FlexLayoutDirection,
  FlexLayoutWrap,
  LayoutDistribution,
  LayoutItemKind,
} from '@retikz/layout';
import type { IRPlot } from '@retikz/plot';
import type { IRSurface } from '@retikz/standard/presentation';
import { createSurface } from '@retikz/standard/presentation';

import { ChartPresentationSlot } from '../constants';
import type { IRChartDefaults, IRChartPresentation, IRChartSource } from '../schemas';
import type { ChartPresentationResolution, CanonicalChartLayout } from './types';

const DEFAULT_CARTESIAN_CHART_LAYOUT: CanonicalChartLayout = { width: 800, height: 500 };

const DEFAULT_POLAR_CHART_LAYOUT: CanonicalChartLayout = { width: 400, height: 500 };

type TextSlot = 'title' | 'subtitle' | 'note' | 'source';

/** 读取 Plot 默认视图实际使用的坐标系 */
const defaultCoordinateTypeOf = (plot: IRPlot): string | undefined => {
  if (plot.coordinate !== undefined) return plot.coordinate.type;
  const composition = plot.composition;
  return composition?.views?.find(view => view.id === composition.defaultView)?.coordinate.type;
};

/** 按最终坐标系补齐 Chart 外部尺寸，同时保留 authored dimension 优先级 */
const resolveChartLayout = (source: IRChartSource, plot: IRPlot): CanonicalChartLayout => {
  const coordinateType = defaultCoordinateTypeOf(plot);
  const defaults =
    coordinateType === 'polar-1d' || coordinateType === 'polar-2d'
      ? DEFAULT_POLAR_CHART_LAYOUT
      : DEFAULT_CARTESIAN_CHART_LAYOUT;

  return { ...defaults, ...source.layout };
};

/** 对已存在的 presentation 区域应用生成 defaults 与显式 Source */
const textNodeOf = (
  slot: TextSlot,
  region: NonNullable<IRChartPresentation[TextSlot]>,
  defaults: IRChartDefaults,
  id: string | undefined,
): IRNode => {
  const regionDefaults = defaults.presentation?.[slot];
  return {
    type: 'node',
    ...(id === undefined ? {} : { id }),
    position: [0, 0],
    text: region.text,
    style: {
      fill: 'none',
      stroke: 'none',
      strokeWidth: 0,
      ...(regionDefaults?.style ?? {}),
      ...(region.style ?? {}),
    },
    layout: {
      padding: 0,
      margin: 0,
      ...(regionDefaults?.layout ?? {}),
      ...(region.layout ?? {}),
    },
  };
};

const flexOf = (
  presentation: IRChartPresentation,
  plot: IRPlot,
  defaults: IRChartDefaults,
  id: string | undefined,
): Readonly<{ content: IRFlexLayout; slots: ReadonlyArray<'title' | 'subtitle' | 'plot' | 'note' | 'source'> }> => {
  const children: Array<IRFlexLayoutItem> = [];
  const slots: Array<'title' | 'subtitle' | 'plot' | 'note' | 'source'> = [];

  const appendText = (slot: TextSlot): void => {
    const region = presentation[slot];
    if (region === undefined) return;

    slots.push(slot);
    children.push({
      kind: LayoutItemKind.Flex,
      key: `chart.presentation.${slot}`,
      child: textNodeOf(slot, region, defaults, id === undefined ? undefined : `${id}/presentation/${slot}`),
    });
  };

  appendText('title');
  appendText('subtitle');
  slots.push(ChartPresentationSlot.Plot);
  children.push({ kind: LayoutItemKind.Flex, key: 'chart.plot', child: plot, grow: 1, min: 0 });
  appendText('note');
  appendText('source');

  return {
    content: createFlexLayout({
      direction: FlexLayoutDirection.Column,
      wrap: FlexLayoutWrap.NoWrap,
      gap: { column: 0, row: defaults.layout?.gap ?? 0 },
      justifyContent: LayoutDistribution.Start,
      alignContent: LayoutDistribution.Start,
      children,
    }),
    slots,
  };
};

/**
 * 按固定顺序（标题、副标题、绘图区、注释、来源）组装图表展示布局与外层 Surface
 * @param source 待解析的 Chart Source IR
 * @param plot 已生成的完整 Plot IR
 * @param defaults 合成后的 Chart 外壳默认配置
 * @returns 包含 Surface、最终 border-box 尺寸与实际出现槽位顺序的展示层解析结果
 */
export const resolveChartPresentation = (
  source: IRChartSource,
  plot: IRPlot,
  defaults: IRChartDefaults,
): ChartPresentationResolution => {
  const id = source.id;
  const resolved =
    source.presentation === undefined
      ? { content: plot, slots: [ChartPresentationSlot.Plot] as const }
      : flexOf(source.presentation, plot, defaults, id);
  const surface: IRSurface = createSurface({
    namespace: 'standard',
    type: 'surface',
    ...(id === undefined ? {} : { id }),
    child: resolved.content,
    padding: source.layout?.padding ?? defaults.layout?.padding,
    background: source.background ?? defaults.background,
  });

  return {
    surface,
    layout: resolveChartLayout(source, plot),
    slots: resolved.slots,
  };
};
