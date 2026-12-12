import type { CssColorValue, NonEmptyReadonlyArray, ThemeMode } from '@retikz/core';
import { resolveDefaultCoreThemeColors } from '@retikz/core';

import type { IRPlotDefaults } from '../../schemas';
import {
  getNeutralAxisDefaults,
  getNeutralLegendDefaults,
  getNeutralPaletteDefaults,
  getNeutralPlotAreaDefaults,
  getNeutralTypographyDefaults,
} from './preset';

/**
 * 构造随主题明暗模式变化的中性 Plot 视觉默认值基线
 * @param mode 当前生效的 Core 主题模式
 * @param categorical 默认分类调色板，缺省取当前模式的 Core 默认分类色板
 * @returns 完整的中性 Plot 默认视觉配置
 */
export const buildNeutralPlotDefaults = (
  mode: ThemeMode,
  categorical: NonEmptyReadonlyArray<CssColorValue> = resolveDefaultCoreThemeColors(mode).categorical,
): IRPlotDefaults => ({
  plotArea: getNeutralPlotAreaDefaults(mode),
  typography: getNeutralTypographyDefaults(mode),
  axis: getNeutralAxisDefaults(mode),
  legend: getNeutralLegendDefaults(mode),
  palette: getNeutralPaletteDefaults(categorical),
});
