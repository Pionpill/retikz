import type { IRGraphicStyle } from '@retikz/core';
import { mergeGraphicStyle } from '@retikz/core';
import type { JsonObject, JsonValue } from '@retikz/foundation';
import type { IRPlotPointMark } from '@retikz/plot';
import { BuiltinPlotMark } from '@retikz/plot';

import type { ChartMarkResolveContext } from '../../_chart/contract';
import { pointFieldMappingOf, requiredFieldOf } from './encoding';
import type { IRPointProperties } from './schema';

/** 将 Chart 字段映射下沉为 Plot 字段简写或具名尺度绑定 */
const markEncodingOf = (encodings: JsonObject, name: string): string | { field: string; scale: string } | undefined => {
  if (!Object.hasOwn(encodings, name)) return undefined;
  const mapping = pointFieldMappingOf(encodings[name], ['recipe', 'encodings', name]);
  return mapping.scale === undefined ? mapping.field : { field: mapping.field, scale: mapping.scale };
};

/**
 * 将常量透明度配置规范化为 Plot 接受的独立通道对象格式
 * @param properties 包含可选 `opacity` 字段的属性对象
 * @returns 规范化后的透明度对象，未配置时返回 `undefined`
 */
export const markOpacityOf = (properties: JsonObject): JsonObject | undefined => {
  const opacity = properties.opacity as IRGraphicStyle['opacity'];
  return typeof opacity === 'number' ? { overall: opacity } : opacity;
};

/**
 * 按后写覆盖原则合并多组图元属性，同时逐通道合并 `opacity`
 * @template T 包含可选 `opacity` 字段的属性对象类型
 * @param properties 按优先级从低到高排列的属性片段列表
 * @returns 合并后的属性对象
 */
export const mergeMarkProperties = <T extends { opacity?: IRGraphicStyle['opacity'] }>(
  ...properties: Array<T | undefined>
): T => ({
  ...Object.assign({}, ...properties),
  ...mergeGraphicStyle(...properties.map(value => ({ opacity: value?.opacity }))),
});

const copyConstantProperty = (target: JsonObject, properties: JsonObject, name: string): void => {
  if (Object.hasOwn(properties, name)) target[name] = properties[name];
};

const copyRawProperty = (target: JsonObject, properties: JsonObject, name: string): void => {
  if (Object.hasOwn(properties, name)) target[name] = properties[name];
};

const pointVisualSlots = ['color', 'size', 'opacity', 'shape'] as const;

const pointConstantPropertySlots: ReadonlyArray<keyof IRPointProperties> = [
  'textColor',
  'fill',
  'stroke',
  'strokeWidth',
  'rotate',
  'minimumSize',
  'zIndex',
  'align',
  'lineHeight',
  'maxTextWidth',
  'cornerRadius',
  'scale',
  'padding',
  'margin',
  'dashed',
  'dotted',
  'dashPattern',
  'font',
  'boundary',
  'shadow',
  'blendMode',
];

const pointRawPropertySlots: ReadonlyArray<keyof IRPointProperties> = ['dx', 'dy', 'label', 'autoPadding'];

const isJsonObject = (value: JsonValue): value is JsonObject =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** Plot Point mark resolver 实际读取的 property slots */
export const pointPropertySlots: ReadonlyArray<keyof IRPointProperties> = [
  ...pointVisualSlots,
  ...pointConstantPropertySlots,
  ...pointRawPropertySlots,
];

/** 不包含常量尺寸的 Point property slots */
export const pointPropertySlotsWithoutSize = pointPropertySlots.filter(slot => slot !== 'size');

/**
 * 将点图字段映射与常量属性解析为 Plot Point mark IR
 * @param encodings 经编码解析后的直接字段映射对象
 * @param properties 合并后的点图常量属性对象
 * @param options 可选的坐标系视图绑定配置
 * @returns 生成的 `IRPlotPointMark`
 */
export const resolvePointMark = (
  encodings: JsonObject,
  properties: JsonObject,
  options: Readonly<{ coordinateView?: string }> = {},
): IRPlotPointMark => {
  const x = requiredFieldOf(encodings, 'x', ['recipe', 'encodings', 'x']);
  const y = requiredFieldOf(encodings, 'y', ['recipe', 'encodings', 'y']);
  const bindings: IRPlotPointMark['encodings'] = { position: { x: { field: x }, y: { field: y } } };
  const fixed: JsonObject = {};
  const mark: IRPlotPointMark = { type: BuiltinPlotMark.Point, encodings: bindings, properties: fixed };
  if (options.coordinateView !== undefined) mark.coordinateView = options.coordinateView;
  for (const name of pointVisualSlots) {
    if (name === 'opacity') continue;
    const binding = markEncodingOf(encodings, name);
    if (binding !== undefined) bindings[name] = binding;
    if (Object.hasOwn(properties, name)) fixed[name] = properties[name];
  }
  const opacity = markOpacityOf(properties);
  if (opacity !== undefined) fixed.opacity = opacity;
  const overall = markEncodingOf(encodings, 'opacity');
  if (overall !== undefined) bindings.opacity = { overall };
  for (const name of pointConstantPropertySlots) copyConstantProperty(fixed, properties, name);
  for (const name of pointRawPropertySlots) copyRawProperty(fixed, properties, name);

  return mark;
};

const objectOf = (source: JsonObject, key: string): JsonObject => {
  if (!Object.hasOwn(source, key)) return {};
  const value = source[key];
  return isJsonObject(value) ? value : {};
};

/**
 * 合并作者侧图元继承的槽位与显式声明的槽位，显式属性与映射优先
 * @param context Chart mark 解析上下文
 * @returns 合并后的 `encodings` 与 `properties`
 */
export const markSlotsOf = (
  context: ChartMarkResolveContext,
): Readonly<{ encodings: JsonObject; properties: JsonObject }> => {
  const explicitEncodings = objectOf(context.source, 'encodings');
  const explicitProperties = objectOf(context.source, 'properties');
  const encodings = { ...context.inherited.encodings };

  for (const name of Object.keys(explicitProperties)) {
    if (name === 'opacity') {
      const opacity = explicitProperties.opacity as IRGraphicStyle['opacity'];
      if (typeof opacity !== 'number' && opacity?.overall === undefined) continue;
    }
    delete encodings[name];
  }

  return {
    encodings: { ...encodings, ...explicitEncodings },
    properties: mergeMarkProperties(context.inherited.properties, explicitProperties),
  };
};
