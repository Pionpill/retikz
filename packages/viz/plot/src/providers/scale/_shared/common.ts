import { extent as d3Extent } from 'd3-array';
import {
  interpolateBlues as d3InterpolateBlues,
  interpolateBrBG as d3InterpolateBrBG,
  interpolateCividis as d3InterpolateCividis,
  interpolateGreens as d3InterpolateGreens,
  interpolateGreys as d3InterpolateGreys,
  interpolateInferno as d3InterpolateInferno,
  interpolateMagma as d3InterpolateMagma,
  interpolateOranges as d3InterpolateOranges,
  interpolatePiYG as d3InterpolatePiYG,
  interpolatePlasma as d3InterpolatePlasma,
  interpolatePRGn as d3InterpolatePRGn,
  interpolatePuOr as d3InterpolatePuOr,
  interpolatePurples as d3InterpolatePurples,
  interpolateRdBu as d3InterpolateRdBu,
  interpolateRdGy as d3InterpolateRdGy,
  interpolateRdYlBu as d3InterpolateRdYlBu,
  interpolateRdYlGn as d3InterpolateRdYlGn,
  interpolateReds as d3InterpolateReds,
  interpolateSpectral as d3InterpolateSpectral,
  interpolateTurbo as d3InterpolateTurbo,
  interpolateViridis as d3InterpolateViridis,
  schemeCategory10 as d3SchemeCategory10,
} from 'd3-scale-chromatic';

import { RetikzPlotError } from '../../../error';
import { BuiltinPlotColorScheme } from '../../../schemas';
import { BUILTIN_COLOR_SCHEMES } from './constants';

/** 默认目标刻度数（d3 ticks 的提示值，非硬约束——实际数量按 nice 区间取整定） */
export const DEFAULT_TICK_COUNT = 5;

/** 默认 Plot 分类调色板：来自 d3-scale-chromatic schemeCategory10 */
export const DEFAULT_PLOT_COLORS = [...d3SchemeCategory10];

/**
 * 计算数值数组的 `[min, max]` 范围；空数组或无有效数值时回退为 `[0, 1]`
 * @param values 待求极值的数值列表
 * @returns `[min, max]` 二元组
 */
export const safeExtent = (values: Array<number>): [number, number] => {
  // d3 extent 空集返回 [undefined, undefined]（相关元组：lo 为 undefined 则 hi 必然也是）
  const [lo, hi] = d3Extent(values);
  return lo === undefined ? [0, 1] : [lo, hi];
};

/**
 * 按配色方案名查找归一化位置（`0` 到 `1`）到颜色字符串的插值函数
 * @param name 内置或自定义配色方案名称
 * @returns 接收 `[0, 1]` 归一化参数并返回颜色字符串的插值器
 */
export type ColorSchemeResolver = (name: string) => (t: number) => string;

/** 内置配色方案名到 `d3-scale-chromatic` 插值函数的映射表 */
export const SCHEME_INTERPOLATORS: Record<BuiltinPlotColorScheme, (t: number) => string> = {
  [BuiltinPlotColorScheme.Blues]: d3InterpolateBlues,
  [BuiltinPlotColorScheme.Greens]: d3InterpolateGreens,
  [BuiltinPlotColorScheme.Greys]: d3InterpolateGreys,
  [BuiltinPlotColorScheme.Oranges]: d3InterpolateOranges,
  [BuiltinPlotColorScheme.Purples]: d3InterpolatePurples,
  [BuiltinPlotColorScheme.Reds]: d3InterpolateReds,
  [BuiltinPlotColorScheme.Viridis]: d3InterpolateViridis,
  [BuiltinPlotColorScheme.Magma]: d3InterpolateMagma,
  [BuiltinPlotColorScheme.Inferno]: d3InterpolateInferno,
  [BuiltinPlotColorScheme.Plasma]: d3InterpolatePlasma,
  [BuiltinPlotColorScheme.Cividis]: d3InterpolateCividis,
  [BuiltinPlotColorScheme.Turbo]: d3InterpolateTurbo,
  [BuiltinPlotColorScheme.BrBG]: d3InterpolateBrBG,
  [BuiltinPlotColorScheme.PRGn]: d3InterpolatePRGn,
  [BuiltinPlotColorScheme.PiYG]: d3InterpolatePiYG,
  [BuiltinPlotColorScheme.PuOr]: d3InterpolatePuOr,
  [BuiltinPlotColorScheme.RdBu]: d3InterpolateRdBu,
  [BuiltinPlotColorScheme.RdGy]: d3InterpolateRdGy,
  [BuiltinPlotColorScheme.RdYlBu]: d3InterpolateRdYlBu,
  [BuiltinPlotColorScheme.RdYlGn]: d3InterpolateRdYlGn,
  [BuiltinPlotColorScheme.Spectral]: d3InterpolateSpectral,
};

/**
 * 按名称解析内置配色方案插值器
 * @param name 内置配色方案名称
 * @returns 对应的颜色插值函数
 * @throws {RetikzPlotError} 当 `name` 不在内置配色方案集合中时抛出
 */
export const builtinColorSchemeInterpolator: ColorSchemeResolver = name => {
  if (!BUILTIN_COLOR_SCHEMES.has(name)) {
    throw new RetikzPlotError(`plot: unknown color scheme "${name}"; register it via options.colorSchemes`);
  }

  return SCHEME_INTERPOLATORS[name as BuiltinPlotColorScheme];
};

/**
 * 创建优先查找内置配色方案、再查找自定义配色表的解析器
 * @param custom 可选自定义命名配色插值器表
 * @returns 按名称返回颜色插值函数的解析器；未命中时抛出 `RetikzPlotError`
 */
export const createColorSchemeResolver =
  (custom?: Record<string, (t: number) => string>): ColorSchemeResolver =>
  name => {
    if (BUILTIN_COLOR_SCHEMES.has(name)) return SCHEME_INTERPOLATORS[name as BuiltinPlotColorScheme];

    const customInterpolator = custom?.[name];
    if (customInterpolator !== undefined) return customInterpolator;

    throw new RetikzPlotError(`plot: unknown color scheme "${name}"; register it via options.colorSchemes`);
  };

/**
 * 将 `rgb(...)` / `rgba(...)` 颜色字符串归一化为 6 位十六进制颜色，其余格式原样返回
 * @param color 待归一化的颜色字符串
 * @returns 6 位十六进制颜色字符串或原字符串
 */
export const toHexColor = (color: string): string => {
  const match = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(color);
  if (!match) return color;

  const channel = (text: string): string =>
    Math.max(0, Math.min(255, Math.round(Number(text))))
      .toString(16)
      .padStart(2, '0');

  return `#${channel(match[1])}${channel(match[2])}${channel(match[3])}`;
};

/** 离散化色阶缺省配色方案（感知均匀、色盲友好） */
const DEFAULT_DISCRETE_SCHEME = BuiltinPlotColorScheme.Viridis;

/**
 * 从命名配色方案在 `[0, 1]` 区间等距采样指定数量的离散十六进制颜色
 * @description 当 `count <= 1` 时取中点 `0.5`；`count >= 2` 时包含 `0` 与 `1` 两端颜色
 * @param scheme 配色方案名称；省略时默认使用 `viridis`
 * @param count 需要采样的离散颜色数量
 * @param resolveScheme 配色方案解析器，默认使用 `builtinColorSchemeInterpolator`
 * @returns 采样并归一化为十六进制的颜色列表
 */
export const sampleSchemeColors = (
  scheme: string | undefined,
  count: number,
  resolveScheme: ColorSchemeResolver = builtinColorSchemeInterpolator,
): Array<string> => {
  const interpolator = resolveScheme(scheme ?? DEFAULT_DISCRETE_SCHEME);
  if (count <= 1) return [toHexColor(interpolator(0.5))];
  return Array.from({ length: count }, (_unused, index) => toHexColor(interpolator(index / (count - 1))));
};

/**
 * 将数值（含时间戳）映射为颜色字符串的连续颜色求值函数
 * @param value 输入数值或毫秒时间戳
 * @returns 对应的颜色字符串
 */
export type ColorScaleEvaluator = (value: number) => string;
