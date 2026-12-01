import type { IRChild, IRGradientStop, IRNode, IRScope, IRShapeValue } from '@retikz/core';
import type { BoundsRect } from '@retikz/math';
import { createLegend } from '@retikz/standard/presentation';

import type { CanonicalLegendGuideTokens } from '../../resolve/theme';
import type { LegendChannelValue, LegendOrient, LegendPosition } from '../../schemas';
import { PlotLayerZIndex } from '../../schemas';
import { guideTextSourceProps } from '../../shared';

/**
 * 一个离散 legend 条目：swatch 视觉量 + 标签
 * @description color = 色块填充；shape = glyph 名（形状 swatch）；radius = size 梯度符号半径；opacity = 透明度块。
 *   一个条目按 channel 取其中一种视觉量；label 是已格式化的文本（formatter 在 expand 侧据 fieldType 选定）
 */
export type LegendEntry = {
  /** 按声明顺序叠加的分类图例符号 */
  symbols?: Array<{
    /** 选择点状或线状图例符号 */
    kind: 'point' | 'line';
    /** 该符号与实际图元共用的绘制输入 */
    paint: NonNullable<NonNullable<IRNode['style']>['fill']>;
  }>;
  /** 条目标签（类别串 / 代表值 / 区间） */
  label: string;
  /** 色块填充色（color / 分箱 swatch） */
  color?: string;
  /** glyph 形状名（shape swatch） */
  shape?: IRShapeValue;
  /** glyph 视觉盒尺寸（shape swatch） */
  symbolSize?: number;
  /** size 梯度符号半径（px） */
  radius?: number;
  /** 透明度（opacity 块；0..1） */
  opacity?: number;
};

/** 连续色带 ramp：渐变 stop（offset 0..1 + 色）+ 沿带刻度（offset 0..1 + 标签） */
export type LegendRamp = {
  /** 渐变 stop（喂 core linearGradient paint server） */
  stops: Array<IRGradientStop>;
  /** 沿带刻度标签（offset 0..1） */
  ticks: Array<{
    /** 刻度在连续色带上的归一化位置 */
    offset: number;
    /** 该刻度显示的格式化文字 */
    label: string;
  }>;
};

/**
 * lowerLegend 入参：已解析的 legend 内容（形态 + 条目 / ramp + 摆放）
 * @description 形态选择（swatch / ramp）与颜色 / 代表值由 expand 据 descriptor + scale 求好后传入；
 *   本函数只管几何摆放与 core 节点产出（关注点分离：求值在 expand、绘制在 guide）
 */
export type LegendLoweringOptions = {
  /** 形态：swatch（离散 / 分箱 / size / opacity）或 ramp（连续色带） */
  form: 'swatch' | 'ramp';
  /** 绑定通道（决定 swatch 视觉量取色 / 形状 / 半径 / 透明度） */
  channel: LegendChannelValue;
  /** 标题（缺省 = 绑定字段名；undefined → 不画标题） */
  title?: IRNode['text'];
  /** 离散条目（form==='swatch'） */
  entries: Array<LegendEntry>;
  /** 连续色带（form==='ramp'） */
  ramp?: LegendRamp;
  /** 摆放位置（预留带所在边） */
  position: LegendPosition;
  /** 条目排布方向 */
  orient: LegendOrient;
  /** label 字号 */
  fontSize: number;
  /** 预留带矩形（plotArea 旁的 legend 带；条目从带左上角起摆） */
  band: BoundsRect;
  /** legend scope id（稳定，'legend' 前缀；anchor / 识别用） */
  id?: string;
  /** legend 语义图层的 core zIndex */
  zIndex?: number;
  /** 已按 resolved Plot defaults < LegendGuide.style 合并的视觉 token */
  style: CanonicalLegendGuideTokens;
};

/** 把 Plot 的通道样本和文本交给 Standard 排版，Plot 只决定样式与预留带的位置 */
export const lowerLegend = (options: LegendLoweringOptions): IRScope => {
  const { band, style, orient, ramp } = options;
  const textNode = (text: IRNode['text'], tokens: typeof style.label): IRNode => {
    const props = guideTextSourceProps(tokens, options.fontSize);
    return {
      type: 'node',
      text,
      ...props,
      style: { ...props.style, stroke: 'none', fill: 'none' },
      layout: { ...props.layout, padding: 0 },
    };
  };
  const glyph = (
    shape: IRShapeValue,
    width: number,
    height: number,
    fill: NonNullable<IRNode['style']>['fill'],
    opacity?: number,
  ): IRNode => ({
    type: 'node',
    shape,
    style: { fill, stroke: 'none', strokeWidth: 0, ...(opacity === undefined ? {} : { opacity: { fill: opacity } }) },
    layout: { minimumSize: { width, height }, padding: 0 },
  });
  const sampleOf = (entry: LegendEntry): IRChild => {
    const side = entry.radius !== undefined ? entry.radius * Math.SQRT2 : (entry.symbolSize ?? style.swatchSize);
    if (entry.symbols !== undefined)
      return {
        type: 'scope',
        children: entry.symbols.map(symbol =>
          symbol.kind === 'line'
            ? glyph('rectangle', side, 2, symbol.paint)
            : glyph('circle', side / 2, side / 2, symbol.paint),
        ),
      };
    return glyph(
      entry.shape ?? (entry.radius === undefined ? 'rectangle' : 'circle'),
      side,
      side,
      entry.color ?? 'currentColor',
      entry.opacity,
    );
  };
  const vertical = orient === 'vertical';
  const content =
    options.form === 'ramp' && ramp !== undefined
      ? {
          kind: 'ramp' as const,
          direction: orient,
          sampleGap: style.swatchGap,
          sample: glyph(
            'rectangle',
            vertical ? style.rampThickness : style.rampLength,
            vertical ? style.rampLength : style.rampThickness,
            { kind: 'linearGradient', angle: vertical ? 90 : 0, stops: ramp.stops },
          ),
          ticks: ramp.ticks
            .map((tick, index) => ({
              key: String(index),
              offset: tick.offset,
              label: textNode(tick.label, style.label),
            }))
            .sort((a, b) => a.offset - b.offset),
        }
      : {
          kind: 'items' as const,
          direction: orient,
          gap: style.entryGap,
          sampleGap: style.swatchGap,
          items: options.entries.map((entry, index) => ({
            key: String(index),
            sample: sampleOf(entry),
            label: textNode(entry.label, style.label),
          })),
        };
  return {
    type: 'scope',
    ...(options.id === undefined ? {} : { id: options.id }),
    transforms: [{ kind: 'translate', x: band.x, y: band.y }],
    zIndex: options.zIndex ?? PlotLayerZIndex.Legend,
    meta: { source: 'plot', layer: 'legend', channel: options.channel },
    defaults: { node: { style: { strokeWidth: 0 }, layout: { padding: 0 } } },
    children: [
      createLegend({
        ...(options.title === undefined ? {} : { title: textNode(options.title, style.title) }),
        titleGap: style.titleGap,
        content,
      }),
    ],
  };
};
