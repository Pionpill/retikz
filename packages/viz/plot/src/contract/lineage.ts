import type { IRChild } from '@retikz/core';
import type { DataLineageOptions, DataLineageRun, DataSourceIdentity, DataRecord } from '@retikz/data';
import type { JsonValue } from '@retikz/foundation';

import type { PlotAnchorResolution, PlotLocatorOptions } from './locator';

/** 溯源记录中保留的行值样本配置 */
export type PlotRowValueOptions = {
  /** 最大记录行数，必须为正整数 */
  maxRows: number;
  /** 允许记录值的字段白名单，必须非空 */
  fields: Array<string>;
};

/** 宿主传入的溯源元数据 */
export type PlotHostLineageMetadata = {
  /** 宿主查询标识 */
  queryId?: string;
  /** 数据集版本引用 */
  datasetVersion?: string;
  /** AI 计划标识 */
  aiPlanId?: string;
  /** 提示词哈希或引用摘要 */
  promptHash?: string;
  /** 权限策略标识 */
  permissionPolicyId?: string;
  /** 宿主自定义可序列化扩展元数据 */
  extra?: Record<string, JsonValue>;
};

/** 宿主元数据透传开关配置 */
export type PlotHostLineageMetadataOptions = {
  /** 是否透传 `queryId` 与 `datasetVersion` */
  query?: boolean;
  /** 是否透传 AI 相关引用 */
  ai?: {
    /** 是否保留宿主提供的 `promptHash` */
    promptReference?: boolean;
    /** 是否保留宿主提供的 `aiPlanId` */
    planReference?: boolean;
  };
  /** 是否透传 `permissionPolicyId` */
  permission?: boolean;
  /** 是否透传 `extra` */
  extra?: boolean;
};

/** Plot 溯源采集的运行时开关配置 */
export type PlotLineageOptions = {
  /** 数据层溯源选项；默认仅记录数据来源身份与变换步骤 */
  data?: DataLineageOptions;
  /** 是否补充图元 `id`；绘图标识、数据引用与图元索引和类型始终记录 */
  markIdentity?: boolean;
  /** 是否记录图元编码消费的字段与通道名（不包含具体行值） */
  markEncoding?: boolean;
  /** 是否记录根变换与图元局部变换的分段关系 */
  transformScopes?: boolean;
  /** 是否记录比例尺名称、类型、定义域与值域摘要及通道绑定 */
  scaleMappings?: boolean;
  /** 是否记录单坐标系简写与组合布局中的视图、分面和轨道摘要 */
  layoutContext?: boolean;
  /** 是否记录数据项或系列定位地址与最终锚点 */
  locatorAnchors?: boolean;
  /** 是否记录最终行值样本；启用时必须指定允许的字段列表与最大行数 */
  rowValues?: false | PlotRowValueOptions;
  /** 透传宿主提供的查询、AI 或权限元数据 */
  hostMetadata?: false | PlotHostLineageMetadataOptions;
};

/** 图元编码的单个字段引用摘要 */
export type PlotLineageEncodingField = {
  /** 编码通道名称 */
  channel: string;
  /** 通道消费的数据字段路径 */
  field: string;
  /** 通道绑定的比例尺名称 */
  scale?: string;
};

/** 图元对应的数据变换作用域摘要 */
export type PlotLineageTransformScope = {
  /** 根级数据变换类型列表 */
  root: Array<string>;
  /** 图元局部数据变换类型列表 */
  mark: Array<string>;
};

/** 单个图元的溯源摘要 */
export type PlotMarkLineage = {
  /** 图元在 `spec.marks` 中的下标 */
  markIndex: number;
  /** 图元标识 */
  markId?: string;
  /** 图元类型 */
  markType: string;
  /** 图元编码引用的字段列表 */
  encoding?: Array<PlotLineageEncodingField>;
  /** 根级与图元局部数据变换作用域摘要 */
  transformScope?: PlotLineageTransformScope;
  /** 图元最终数据行值样本 */
  rowValues?: Array<DataRecord>;
};

/** 单个图元局部数据变换的溯源事件集合 */
export type PlotMarkDataLineage = {
  /** 图元在 `spec.marks` 中的下标 */
  markIndex: number;
  /** 图元局部数据变换产生的运行事件 */
  events: DataLineageRun['events'];
};

/** 绑定到某个比例尺的图元通道引用摘要 */
export type PlotScaleChannelLineage = {
  /** 图元在 `spec.marks` 中的下标 */
  markIndex: number;
  /** 绑定到该比例尺的通道名称 */
  channel: string;
  /** 通道消费的数据字段路径 */
  field?: string;
};

/** 单个比例尺的配置与使用方溯源摘要 */
export type PlotScaleLineage = {
  /** 比例尺名称 */
  name: string;
  /** 比例尺类型 */
  type: string;
  /** 声明的定义域摘要 */
  domain?: JsonValue;
  /** 声明的值域摘要 */
  range?: JsonValue;
  /** 使用该比例尺的图元通道列表 */
  channels?: Array<PlotScaleChannelLineage>;
};

/** 绘图坐标系与组合布局的溯源摘要 */
export type PlotLayoutLineage = {
  /** 坐标系类型 */
  coordinateType?: string;
  /** 是否声明了坐标组合结构 */
  hasComposition: boolean;
  /** 组合结构中声明的坐标视图标识列表 */
  coordinateViews?: Array<string>;
  /** 组合结构中声明的分面排列摘要 */
  facets?: Array<{
    /** 分面排列标识 */
    id: string;
    /** 分面复用的模板坐标视图标识 */
    view: string;
  }>;
  /** 组合结构中声明的共享轨道排列摘要 */
  tracks?: Array<{
    /** 共享轨道排列标识 */
    id: string;
    /** 该排列包含的轨道数量 */
    count: number;
  }>;
};

/** Plot 一次下沉执行产出的完整溯源记录 */
export type PlotLineageRun = {
  /** 绘图标识 */
  plotId?: string;
  /** 数据集引用名 */
  dataReference: string;
  /** 数据层根变换与各图元局部变换的溯源记录 */
  data: {
    /** 根级数据变换的溯源记录 */
    root: DataLineageRun;
    /** 各图元局部数据变换的溯源记录 */
    marks: Array<PlotMarkDataLineage>;
  };
  /** 各图元的可视语义溯源摘要 */
  marks: Array<PlotMarkLineage>;
  /** 各比例尺的溯源摘要 */
  scales?: Array<PlotScaleLineage>;
  /** 坐标系与组合布局的溯源摘要 */
  layout?: PlotLayoutLineage;
  /** 经开关过滤后的宿主元数据 */
  hostMetadata?: PlotHostLineageMetadata;
};

/** `lowerPlotWithLineage` 的返回结果，同时包含 Core IR 子节点与溯源记录 */
export type PlotLineageLowerResult = {
  /** 下沉生成的 Core IR 子节点 */
  children: Array<IRChild>;
  /** 本次编译产生的绘图溯源产物 */
  lineage: PlotLineageRun;
};

/** 定位查询命中的地址与最终锚点摘要 */
export type PlotLocatorAnchorLineage = {
  /** 定位器查询地址 */
  address: string;
  /** 定位器解析出的最终锚点 */
  anchor: PlotAnchorResolution;
};

/** 按数据项查询得到的溯源信息 */
export type PlotDatumLineage = {
  /** 查询类型判别值，固定为 `'datum'` */
  queryKind: 'datum';
  /** 图元在 `spec.marks` 中的下标 */
  markIndex: number;
  /** 数据项在变换结果中的下标 */
  transformedIndex: number;
  /** 数据项在原始数据源中的来源身份 */
  sourceIdentity?: DataSourceIdentity;
  /** 所属图元的溯源摘要 */
  mark?: PlotMarkLineage;
  /** 定位地址与锚点摘要；仅在开启 `locatorAnchors` 时记录 */
  locatorAnchor?: PlotLocatorAnchorLineage;
};

/** 按系列值查询得到的溯源信息 */
export type PlotSeriesLineage = {
  /** 查询类型判别值，固定为 `'series'` */
  queryKind: 'series';
  /** 图元在 `spec.marks` 中的下标 */
  markIndex?: number;
  /** 查询的系列值 */
  seriesValue: string | number;
  /** 所属图元的溯源摘要 */
  mark?: PlotMarkLineage;
  /** 定位地址与锚点摘要；仅在开启 `locatorAnchors` 时记录 */
  locatorAnchor?: PlotLocatorAnchorLineage;
};

/** 定位查询返回的溯源信息联合，按 `queryKind` 区分数据项与系列 */
export type PlotLocatorQueryLineage = PlotDatumLineage | PlotSeriesLineage;

/** 锚点定位与对应溯源信息的组合解析结果 */
export type PlotLineageAnchorResolution = {
  /** 定位器解析出的场景锚点 */
  anchor: PlotAnchorResolution;
  /** 该锚点对应的溯源摘要 */
  lineage: PlotLocatorQueryLineage;
};

/** 同时返回场景锚点与数据溯源信息的定位器 */
export type PlotLineageLocator = {
  /** 按变换后行索引查询数据项锚点与溯源信息 */
  datum: (transformedIndex: number, options?: PlotLocatorOptions) => PlotLineageAnchorResolution | null;
  /** 按系列值查询系列锚点与溯源信息 */
  series: (value: string | number, options?: PlotLocatorOptions) => PlotLineageAnchorResolution | null;
  /** 按点路径地址解析锚点与溯源信息 */
  resolve: (address: string) => PlotLineageAnchorResolution | null;
};
