import type { JsonObject } from '@retikz/foundation';
import type { IRPlotMark } from '@retikz/plot';
import { BuiltinPlotPositionAdjustment } from '@retikz/plot';

import type { ChartMarkDefinition } from '../../_chart/contract';
import { defineChartMark } from '../../_chart/contract';
import { markSlotsOf, resolvePointMark } from '../_shared';
import type { IRStripChartJitter } from './schema';
import { StripChartMarkSchema } from './schema';

/**
 * 将条带图字段映射与抖动简写下沉为带 `jitter` 位置调整的 Plot Point mark IR
 * @param encodings 经编码解析后的直接字段映射对象
 * @param properties 合并后的条带图点属性与可选 `jitter` 配置
 * @returns 生成的 Plot Point mark IR
 */
export const resolveStripPointMark = (
  encodings: JsonObject,
  properties: JsonObject & Readonly<{ jitter?: IRStripChartJitter }>,
): IRPlotMark => {
  const point = resolvePointMark(encodings, properties);
  const jitter = properties.jitter;

  return {
    ...point,
    properties: {
      ...point.properties,
      placement: {
        adjustments: [
          {
            kind: BuiltinPlotPositionAdjustment.Jitter,
            ...(jitter === undefined ? {} : jitter),
          },
        ],
      },
    },
  };
};

/** Strip Chart 的 authored mark Definition */
export const stripMarkDefinition: ChartMarkDefinition = defineChartMark({
  kind: 'strip',
  schema: StripChartMarkSchema,
  resolve: context => {
    const slots = markSlotsOf(context);
    return {
      marks: [resolveStripPointMark(slots.encodings, slots.properties)],
    };
  },
});
