import { FieldMeasurementType } from '@retikz/data';
import type { JsonObject, JsonValue } from '@retikz/foundation';
import type { IRPlotGuide } from '@retikz/plot';
import { PlotGuide, BuiltinPlotScale } from '@retikz/plot';

import { chartRecipeId } from '../../_chart/resolve';
import type { ChartEncodingFieldConsumer } from '../../_chart/resolve';
import { RetikzChartError, RetikzChartErrorCode } from '../../error';

const invalidPoint = (message: string, path: ReadonlyArray<string | number>): RetikzChartError =>
  new RetikzChartError({
    code: RetikzChartErrorCode.ResolveInputInvalid,
    message,
    details: { path },
  });

const isJsonObject = (value: JsonValue): value is JsonObject =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * 从已解析的编码对象中读取必需字段名
 * @param values 已解析的字段映射对象
 * @param name 槽位名称
 * @param path 缺失或非法时上报的 Source 路径
 * @returns 非空字段名
 * @throws {RetikzChartError} 当字段缺失或为空时抛出 `CHART_RESOLVE_INPUT_INVALID`
 */
export const requiredFieldOf = (values: JsonObject, name: string, path: ReadonlyArray<string | number>): string => {
  const value = values[name];
  if (typeof value === 'string' && value.length > 0) return value;
  if (isJsonObject(value) && typeof value.field === 'string' && value.field.length > 0) {
    return value.field;
  }

  throw invalidPoint(`Chart field "${name}" is required`, path);
};

/**
 * 从已解析的直接字段映射值中提取字段名与可选具名比例尺
 * @param value 单个编码槽位的解析结果
 * @param path 结构非法时上报的 Source 路径
 * @returns 包含 `field` 与可选 `scale` 的只读对象
 * @throws {RetikzChartError} 当输入既不是非空字符串也不是合法直接字段映射对象时抛出 `CHART_RESOLVE_INPUT_INVALID`
 */
export const pointFieldMappingOf = (
  value: unknown,
  path: ReadonlyArray<string | number>,
): Readonly<{ field: string; scale?: string }> => {
  if (typeof value === 'string' && value.length > 0) return { field: value };
  if (value !== null && !Array.isArray(value) && typeof value === 'object') {
    const mapping = value as Record<string, unknown>;
    const field = mapping.field;
    const scale = mapping.scale;
    if (typeof field === 'string' && field.length > 0 && (scale === undefined || typeof scale === 'string')) {
      return { field, ...(scale === undefined ? {} : { scale }) };
    }
  }

  throw invalidPoint('Chart encoding must be a resolved direct field mapping', path);
};

type PointFieldEncodingSlot = 'x' | 'y' | 'color' | 'size' | 'opacity' | 'shape';

type PointPositionFieldEncodingSlot = Extract<PointFieldEncodingSlot, 'x' | 'y'>;

/**
 * 为指定 Point `chartType` 创建 `x`、`y` 位置通道的字段消费声明
 * @param chartType 全局唯一的配方类型名
 * @returns 位置通道消费声明列表
 */
export const pointPositionFieldConsumersOf = (
  chartType: string,
): ReadonlyArray<ChartEncodingFieldConsumer<PointPositionFieldEncodingSlot>> => [
  {
    slot: 'x',
    scale: {
      family: 'position',
      positionRole: 'x',
      recipeFallback: { name: chartRecipeId(chartType, 'scale.x'), type: BuiltinPlotScale.Linear },
    },
  },
  {
    slot: 'y',
    scale: {
      family: 'position',
      positionRole: 'y',
      recipeFallback: { name: chartRecipeId(chartType, 'scale.y'), type: BuiltinPlotScale.Linear },
    },
  },
];

/**
 * 为指定 Point `chartType` 创建包含位置、颜色、尺寸、透明度与形状通道的完整字段消费声明
 * @param chartType 全局唯一的配方类型名
 * @returns 完整字段消费声明列表
 */
export const pointFieldConsumersOf = (
  chartType: string,
): ReadonlyArray<ChartEncodingFieldConsumer<PointFieldEncodingSlot>> => [
  ...pointPositionFieldConsumersOf(chartType),
  { slot: 'color', scale: { family: 'channel' } },
  {
    slot: 'size',
    outputType: FieldMeasurementType.Continuous,
    scale: { family: 'channel' },
  },
  {
    slot: 'opacity',
    outputType: FieldMeasurementType.Continuous,
    scale: { family: 'channel' },
  },
  { slot: 'shape' },
];

/**
 * 当编码中包含 `size` 字段时返回尺寸图例配置，否则返回 `undefined`
 * @param encodings 经编码解析后的字段映射对象
 * @returns 尺寸图例 guide 配置或 `undefined`
 * @throws {RetikzChartError} 当 `size` 槽位值不是合法直接字段映射时抛出 `CHART_RESOLVE_INPUT_INVALID`
 */
export const sizeGuideOf = (encodings: JsonObject): IRPlotGuide | undefined => {
  if (!Object.hasOwn(encodings, 'size')) return undefined;
  pointFieldMappingOf(encodings.size, ['recipe', 'encodings', 'size']);
  return { type: PlotGuide.Legend, channel: 'size' };
};
