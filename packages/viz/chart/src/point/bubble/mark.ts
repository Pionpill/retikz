import type { JsonObject } from '@retikz/foundation';

import type { ChartMarkDefinition } from '../../_chart/contract';
import { defineChartMark } from '../../_chart/contract';
import { mergeMarkProperties, markSlotsOf, resolvePointMark } from '../_shared';
import { BubbleChartMarkSchema } from './schema';

const bubbleDefaultProperties: JsonObject = {
  autoPadding: 'point-aware',
  opacity: { fill: 0.7 },
  strokeWidth: 1,
};

/**
 * 解析气泡图点图元，在显式属性之前应用默认外观（`autoPadding: 'point-aware'`、`opacity.fill: 0.7`、`strokeWidth: 1`）
 * @param encodings 经编码解析后的直接字段映射对象
 * @param properties 作者侧或继承的点图常量属性
 * @returns 生成的 Plot Point mark IR
 */
export const resolveBubbleMark = (encodings: JsonObject, properties: JsonObject) =>
  resolvePointMark(encodings, mergeMarkProperties(bubbleDefaultProperties, properties));

/** Bubble Chart 的 authored mark Definition */
export const bubbleMarkDefinition: ChartMarkDefinition = defineChartMark({
  kind: 'bubble',
  schema: BubbleChartMarkSchema,
  resolve: context => {
    const slots = markSlotsOf(context);
    return {
      marks: [resolveBubbleMark(slots.encodings, slots.properties)],
    };
  },
});
