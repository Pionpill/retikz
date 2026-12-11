import type { IRDataTransform } from '@retikz/data';
import { BuiltinDataTransform } from '@retikz/data';
import type { JsonObject } from '@retikz/foundation';
import type { IRPlotMark } from '@retikz/plot';
import { BuiltinPlotMark } from '@retikz/plot';

import type { ChartMarkDefinition, ChartMarkResolveContext } from '../../_chart/contract';
import { defineChartMark } from '../../_chart/contract';
import { chartRecipeId } from '../../_chart/resolve';
import { markOpacityOf, mergeMarkProperties, requiredFieldOf, resolvePointMark } from '../_shared';
import type { IRRegressionChartProperties, IRRegressionMark } from './schema';
import { RegressionChartMarkSchema, RegressionTrendCurveSchema } from './schema';

const trendXField = chartRecipeId('regression', 'trend.x');

const trendYField = chartRecipeId('regression', 'trend.y');

type RegressionSeriesMapping = Readonly<{
  field: string;
  scale: string;
}>;

const seriesMappingOf = (encodings: JsonObject): RegressionSeriesMapping | undefined => {
  if (!Object.hasOwn(encodings, 'series')) return undefined;

  const value = encodings.series;
  const fallbackScale = chartRecipeId('regression', 'scale.series');
  if (typeof value === 'string') return { field: value, scale: fallbackScale };

  const mapping = value as JsonObject;

  return {
    field: mapping.field as string,
    scale: typeof mapping.scale === 'string' ? mapping.scale : fallbackScale,
  };
};

const regressionPropertiesOf = (
  context: ChartMarkResolveContext,
  source: IRRegressionMark,
): IRRegressionChartProperties => {
  const inherited = context.inherited.properties as IRRegressionChartProperties;
  const explicit = source.properties ?? {};
  const properties: IRRegressionChartProperties = { ...inherited, ...explicit };
  if (inherited.point !== undefined || explicit.point !== undefined) {
    properties.point = mergeMarkProperties(inherited.point, explicit.point);
  }

  if (inherited.trend !== undefined || explicit.trend !== undefined) {
    properties.trend = mergeMarkProperties(inherited.trend, explicit.trend);
  }

  return properties;
};

const constantPathPropertiesOf = (properties: IRRegressionChartProperties): JsonObject => {
  const trend = properties.trend ?? {};
  const result: JsonObject = {};

  for (const name of ['strokeWidth', 'lineCap', 'lineJoin', 'zIndex', 'dashPattern', 'shadow', 'blendMode'] as const) {
    if (trend[name] !== undefined) result[name] = trend[name];
  }

  const opacity = markOpacityOf(trend);
  if (opacity !== undefined) result.opacity = opacity;
  return result;
};

/**
 * 将回归图语义图元展开为可选观测点、主拟合趋势线与额外拟合趋势线 Plot mark 序列
 * @param encodings 经编码解析后的直接字段映射对象
 * @param properties 合并后的回归拟合与外观属性
 * @param showPoints 是否输出原始观测点图元
 * @returns 包含可选观测点与趋势线的非空 Plot mark 元组
 */
export const resolveRegressionMarkGroup = (
  encodings: JsonObject,
  properties: IRRegressionChartProperties,
  showPoints: boolean | undefined,
): readonly [IRPlotMark, ...Array<IRPlotMark>] => {
  const x = requiredFieldOf(encodings, 'x', ['recipe', 'encodings', 'x']);
  const y = requiredFieldOf(encodings, 'y', ['recipe', 'encodings', 'y']);
  const series = seriesMappingOf(encodings);
  const pointProperties: JsonObject = {
    ...(properties.autoPadding === undefined ? {} : { autoPadding: properties.autoPadding }),
    ...(properties.point ?? {}),
  };
  const pointEncodings: JsonObject = { x, y };

  if (series !== undefined) {
    delete pointProperties.color;
    delete pointProperties.fill;
    pointEncodings.color = { field: series.field, scale: series.scale };
  }

  // 在共享数据上创建一条 mark 局部趋势线，仅额外趋势显式指定 stroke 时覆盖系列颜色
  const createTrend = (settings: IRRegressionChartProperties, explicitStroke = false): IRPlotMark => {
    const smooth: IRDataTransform = {
      kind: BuiltinDataTransform.Smooth,
      params: {
        x,
        y,
        ...(series === undefined ? {} : { groupBy: [series.field] }),
        ...(settings.method === undefined ? {} : { method: settings.method }),
        ...(settings.sampleCount === undefined ? {} : { sampleCount: settings.sampleCount }),
        ...(settings.extent === undefined ? {} : { extent: settings.extent }),
        xAs: trendXField,
        yAs: trendYField,
      },
    };
    const trend = settings.trend ?? {};
    const path: IRPlotMark = {
      type: BuiltinPlotMark.Path,
      transforms: [{ operation: smooth }],
      encodings: {
        position: { x: { field: trendXField }, y: { field: trendYField } },
        order: trendXField,
        ...(series === undefined ? {} : { series: series.field }),
        ...(series === undefined || explicitStroke ? {} : { stroke: { field: series.field, scale: series.scale } }),
      },
      properties: {
        closed: false,
        curve: trend.curve ?? RegressionTrendCurveSchema.parse(undefined),
        ...constantPathPropertiesOf(settings),
        ...(trend.stroke === undefined ? {} : { stroke: trend.stroke }),
      },
    };

    return series === undefined ? { ...path, defaultColorGroup: 'trend' } : path;
  };

  const point = showPoints ? resolvePointMark(pointEncodings, pointProperties) : undefined;
  const trends: [IRPlotMark, ...Array<IRPlotMark>] = [
    createTrend(properties),
    ...(properties.extraMethods ?? []).map(extra =>
      createTrend(
        {
          ...properties,
          ...extra,
          trend: mergeMarkProperties(properties.trend, extra.trend),
        },
        extra.trend?.stroke !== undefined,
      ),
    ),
  ];

  return point === undefined
    ? trends
    : [series === undefined ? { ...point, defaultColorGroup: 'observation' } : point, ...trends];
};

/** 回归标记的作者定义 */
export const regressionMarkDefinition: ChartMarkDefinition = defineChartMark({
  kind: 'regression',
  schema: RegressionChartMarkSchema,
  resolve: context => {
    const source = context.source as IRRegressionMark;
    const encodings: JsonObject = { ...context.inherited.encodings, ...(source.encodings ?? {}) };
    return {
      marks: resolveRegressionMarkGroup(encodings, regressionPropertiesOf(context, source), source.showPoints),
    };
  },
});
