import type { CssColorValue, NonEmptyReadonlyArray } from '@retikz/core';

import type { IRPlotPaletteDefaults } from '../../../schemas';
import { BuiltinPlotColorScheme } from '../../../schemas';
import { PLOT_SHAPE_PALETTE } from '../shape-palette';

/** 根据分类调色板构造中性 Plot 调色板默认配置 */
export const getNeutralPaletteDefaults = (
  categorical: NonEmptyReadonlyArray<CssColorValue>,
): IRPlotPaletteDefaults => ({
  categorical: [...categorical],
  series: [...categorical],
  sequential: BuiltinPlotColorScheme.Viridis,
  diverging: BuiltinPlotColorScheme.RdBu,
  shape: structuredClone(PLOT_SHAPE_PALETTE),
});
