import { ThemeMode } from '@retikz/core';
import type { ValueOf } from '@retikz/foundation';
import { NonBlankStringSchema } from '@retikz/foundation';
import { array, enum as zodEnum, strictObject } from 'zod';

import { PlotColorPaletteSchema, PlotDefaultsSchema, PlotShapePaletteSchema } from './schema';
import { PlotAxisRuleSchema } from './token-rule';

/** Plot 主题默认来源在解析检查结果中的稳定分类 */
export const PlotThemeLayerKind = {
  Neutral: 'neutral',
  Style: 'style',
  Chart: 'chart',
  Source: 'source',
} as const;

/** 校验参与 Plot 默认值级联的单个来源层记录 */
export const PlotDefaultsSourceRecordSchema = strictObject({
  kind: zodEnum(PlotThemeLayerKind).describe('Kind of Plot defaults source'),
  path: NonBlankStringSchema.describe('Stable path for this Plot defaults source'),
  defaults: PlotDefaultsSchema.optional().describe('Sparse defaults contributed by this source'),
}).describe('One Plot defaults source preserved in effective cascade order');

/** 校验参与坐标轴规则级联的单个来源记录 */
export const PlotAxisRuleSourceRecordSchema = strictObject({
  kind: zodEnum(PlotThemeLayerKind).describe('Kind of Plot rule source'),
  sourcePath: NonBlankStringSchema.describe('Stable path of the Plot defaults source that owns this rule'),
  path: NonBlankStringSchema.describe('Stable path for this ordered Plot Axis rule'),
  rule: PlotAxisRuleSchema.describe('Axis rule preserved in effective cascade order'),
}).describe('One Axis rule and its actual Plot source');

/** 校验比例尺、图元与图例共享的完整 Plot 调色板解析结果 */
export const PlotPaletteResolutionSchema = strictObject({
  categorical: PlotColorPaletteSchema.describe('Resolved categorical palette'),
  series: PlotColorPaletteSchema.describe('Resolved mark and series palette'),
  sequential: NonBlankStringSchema.describe('Resolved sequential scheme name'),
  diverging: NonBlankStringSchema.describe('Resolved diverging scheme name'),
  shape: PlotShapePaletteSchema.describe('Resolved categorical shape palette'),
}).describe('Complete Plot palette after the defaults cascade');

/** 校验 Plot 主题默认值的解析与检查结果 */
export const PlotThemeResolutionSchema = strictObject({
  name: NonBlankStringSchema.optional().describe('Optional Core Theme selecting a Plot definition'),
  mode: zodEnum(ThemeMode).describe('Effective Core Theme mode selecting the Neutral Plot defaults'),
  defaults: PlotDefaultsSchema.describe('Resolved Plot defaults before dimension-specific Axis rules'),
  layers: array(PlotDefaultsSourceRecordSchema).min(1).describe('Plot defaults sources in their actual cascade order'),
  rules: array(PlotAxisRuleSourceRecordSchema).describe(
    'Axis rules in their actual cascade order with stable source paths',
  ),
  palette: PlotPaletteResolutionSchema.describe('Complete resolved Plot palette'),
})
  .superRefine((resolution, context) => {
    const neutral = resolution.layers[0];
    if (neutral.kind !== PlotThemeLayerKind.Neutral || neutral.path !== '$default/' + resolution.mode) {
      context.addIssue({
        code: 'custom',
        path: ['layers', 0],
        message: 'Plot defaults cascade must begin with the effective Neutral source',
      });
    }

    const sourcePaths = new Set(resolution.layers.map(layer => layer.path));
    resolution.rules.forEach((source, index) => {
      if (!sourcePaths.has(source.sourcePath) || !source.path.startsWith(source.sourcePath + '/plotRules/')) {
        context.addIssue({
          code: 'custom',
          path: ['rules', index],
          message: 'Plot Axis rule source must identify an effective defaults layer and ordered rule path',
        });
      }
    });
  })
  .describe('Stable JSON-safe Plot defaults resolution and inspection result');

/** Plot 主题默认值来源分类取值 */
export type PlotThemeLayerKind = ValueOf<typeof PlotThemeLayerKind>;
