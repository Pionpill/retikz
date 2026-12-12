import type { DataRecord } from '@retikz/data';
import type { JsonObject, JsonValue } from '@retikz/foundation';

/**
 * 数据来源追踪下沉上下文，贯穿展开、图元与引导组件下沉阶段
 * @description 当所有来源追踪开关均关闭时不构造该对象（传入 `undefined`），下游据此省略 `id` 与 `meta`
 */
export type ProvenanceContext = {
  /** 绘图根节点标识；存在时作为绘图内元素 `id` 的命名空间前缀 */
  plotId?: string;
  /** 数据集引用名，写入根层与逐数据项 `meta` */
  dataReference: string;
  /** 是否为每个数据项节点写入逐数据项 `meta` */
  datumProvenance: boolean;
  /** 数据项标识字段名，用于将字段值绑定为 `<plotId>.datum.<slug>` 形式的节点 `id` */
  datumIdField?: string;
};

/**
 * 数据项标识登记器，按数据行生成 `<plotId>.datum.<slug>` 形式的唯一标识
 * @param row 当前数据行
 * @returns 生成的稳定节点标识
 */
export type DatumIdRegistrar = (row: DataRecord) => string;

/** 单个图元下沉时携带的来源追踪上下文 */
export type MarkProvenance = {
  /** 绘图级来源追踪上下文 */
  context: ProvenanceContext;
  /** 当前图元在 `spec.marks` 中的序号 */
  markIndex: number;
  /** 绘图级数据项标识登记器；未配置 `datumIdField` 或缺少 `plotId` 时省略 */
  registerDatumId?: DatumIdRegistrar;
};

/**
 * 将任意值转为安全的标识路径段
 * @description 非字符串值通过 `String()` 转换；点号会与绘图内命名层级冲突，因此替换为下划线
 * @param value 待转换的任意值
 * @returns 不含点号的路径段字符串
 */
export const slug = (value: unknown): string => String(value).replace(/\./g, '_');

/** plot 来源 meta 的公共前缀字段 */
const PLOT_SOURCE = 'plot';

/** 把 series / datum 值收成 JSON-safe meta 标量 */
const toJsonValue = (value: unknown): JsonValue => {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value;
  return String(value);
};

/**
 * 构造图元图层 Scope 的来源元数据
 * @param markType 图元类型名
 * @param markIndex 图元在 `spec.marks` 中的序号
 * @returns 写入图元图层 Scope 的来源元数据对象
 */
export const markLayerMeta = (markType: string, markIndex: number): JsonObject => ({
  source: PLOT_SOURCE,
  layer: 'mark',
  mark: markType,
  markIndex,
});

/**
 * 构造坐标轴或网格图层 Scope 的来源元数据
 * @param layer 引导图层类别（`'axis'` 或 `'grid'`）
 * @param dimension 绑定的坐标系维度名
 * @returns 写入引导图层 Scope 的来源元数据对象
 */
export const guideLayerMeta = (layer: 'axis' | 'grid', dimension: string): JsonObject => ({
  source: PLOT_SOURCE,
  layer,
  dimension,
});

/**
 * 构造外层 Plot 根 Scope 的来源元数据
 * @param dataReference 绑定的数据集引用名
 * @returns 写入根 Scope 的来源元数据对象
 */
export const rootMeta = (dataReference: string): JsonObject => ({
  source: PLOT_SOURCE,
  dataReference,
});

/**
 * 构造按系列分组路径的来源元数据
 * @param markType 图元类型名
 * @param markIndex 图元在 `spec.marks` 中的序号
 * @param series 当前路径所属的系列值
 * @returns 写入系列 Path 的来源元数据对象
 */
export const seriesPathMeta = (markType: string, markIndex: number, series: unknown): JsonObject => ({
  source: PLOT_SOURCE,
  layer: 'mark',
  mark: markType,
  markIndex,
  series: toJsonValue(series),
});

/**
 * 构造单个数据项节点的来源元数据
 * @param context 绘图级来源追踪上下文
 * @param markType 图元类型名
 * @param markIndex 图元在 `spec.marks` 中的序号
 * @param transformedIndex 当前行在变换后结果中的索引
 * @param sourceIndex 原始数据源中的单行索引
 * @param series 当前数据项所属的系列值
 * @param sourceIndices 聚合行对应的多个原始数据源索引列表；非空时优先于 `sourceIndex`
 * @returns 写入数据项节点的来源元数据对象
 */
export const datumMeta = (
  context: ProvenanceContext,
  markType: string,
  markIndex: number,
  transformedIndex: number,
  sourceIndex: number | undefined,
  series: unknown,
  sourceIndices?: Array<number>,
): JsonObject => {
  const meta: JsonObject = {
    source: PLOT_SOURCE,
    dataReference: context.dataReference,
    mark: markType,
    markIndex,
    transformedIndex,
  };
  if (sourceIndices !== undefined && sourceIndices.length > 0) meta.sourceIndices = [...sourceIndices];
  else if (sourceIndex !== undefined) meta.sourceIndex = sourceIndex;
  if (series !== undefined) meta.series = toJsonValue(series);

  return meta;
};

/**
 * 生成图元图层 Scope 的稳定标识
 * @param plotId 绘图根节点标识
 * @param markId 图元显式声明的标识
 * @param markIndex 图元在 `spec.marks` 中的序号
 * @returns 绘图内唯一图层标识；未提供 `plotId` 时返回 `undefined`
 */
export const markLayerId = (
  plotId: string | undefined,
  markId: string | undefined,
  markIndex: number,
): string | undefined => {
  if (plotId === undefined) return undefined;
  return markId !== undefined ? `${plotId}.${markId}` : `${plotId}.mark.${markIndex}`;
};

/**
 * 生成坐标轴或网格图层 Scope 的稳定标识
 * @param plotId 绘图根节点标识
 * @param guideId 引导组件显式声明的标识
 * @param layer 引导图层类别（`'axis'` 或 `'grid'`）
 * @param dimension 绑定的坐标系维度名
 * @param coordinateView 可选的坐标视图标识
 * @returns 绘图内唯一引导图层标识；未提供 `plotId` 时返回 `undefined`
 */
export const guideLayerId = (
  plotId: string | undefined,
  guideId: string | undefined,
  layer: 'axis' | 'grid',
  dimension: string,
  coordinateView?: string,
): string | undefined => {
  if (plotId === undefined) return undefined;
  if (guideId !== undefined) return layer === 'axis' ? `${plotId}.${guideId}` : `${plotId}.${guideId}.grid`;
  if (coordinateView !== undefined) {
    return `${plotId}.view.${slug(coordinateView)}.${layer}.${dimension}`;
  }

  return `${plotId}.${layer}.${dimension}`;
};
