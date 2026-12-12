import type { ScaleDefinition } from '@retikz/data';
import type { AnyRegressionDefinition } from '@retikz/data';
import type {
  AnyRowSelectorDefinition,
  AnyStatisticsReducerDefinition,
  AnyTransformDefinition,
  ApplyTransformsOptions,
  FieldSourcePathMap,
  FieldFormatDefinition,
  FieldOrderDefinition,
  FieldResolver,
} from '@retikz/data';
import type { BoundsInsets } from '@retikz/math';

import type {
  AnchorIdGenerator,
  AnyChannelDefinition,
  AnyCoordinateDefinition,
  AnyPositionAdjustmentDefinition,
  PlotThemeDefinition,
  LabelResolver,
} from '../../contract';
import type { PlotLabelMeasure } from '../../shared';

export type { CoordinateFrameResolution, MarkDataView } from '../../resolve/coordinate';

/** Plot 运行时布局覆盖，未声明字段沿用默认布局值 */
export type PlotLayoutOverrides = {
  /**
   * 整图宽度（用户坐标单位）
   * @default 480
   */
  width?: number;
  /**
   * 整图高度（用户坐标单位）
   * @default 300
   */
  height?: number;
  /**
   * 标签字号，供测量占位与绘制共用
   * @default 11
   */
  fontSize?: number;
  /** 逐边覆盖自动测量的边距 */
  margin?: Partial<BoundsInsets>;
};

/** Plot 运行时扩展定义集合，内置与自定义定义共用注册与解析流程 */
export type PlotDefinitions = {
  /** 当前请求注入的分类顺序定义 */
  fieldOrders?: ReadonlyArray<FieldOrderDefinition>;
  /** 运行时注入的命名 Plot 主题定义 */
  plotThemeDefinitions?: ReadonlyArray<PlotThemeDefinition>;
  /**
   * 自定义坐标系定义列表
   * @description 用于解析 `coordinate` 中的自定义 `type` 投影几何；遇到未注册类型时直接报错
   */
  coordinates?: Array<AnyCoordinateDefinition>;
  /** 自定义数据变换定义列表，与内置变换共用同一注册表 */
  transforms?: Array<AnyTransformDefinition>;
  /** 当前运行注入的回归拟合定义列表 */
  regressions?: Array<AnyRegressionDefinition>;
  /** 自定义统计归约器定义列表，与内置归约器共用同一注册表 */
  statisticsReducers?: Array<AnyStatisticsReducerDefinition>;
  /** 自定义行选择器定义列表，与内置选择器共用同一注册表 */
  rowSelectors?: Array<AnyRowSelectorDefinition>;
  /** 自定义比例尺定义列表，位置比例尺与通道比例尺共用注册表 */
  scales?: Array<ScaleDefinition>;
  /** 自定义通道定义列表，位置、标签、图元、作用域、节点与路径通道共用注册表 */
  channels?: Array<AnyChannelDefinition>;
  /** 自定义位置调整定义列表，与内置调整按 `kind` 共用注册表 */
  positionAdjustments?: ReadonlyArray<AnyPositionAdjustmentDefinition>;
  /** 自定义字段格式定义列表，提供推断类型与规范化解析器 */
  formats?: Array<FieldFormatDefinition>;
};

/** Plot 使用的本地同步数据计算实现集合 */
export type PlotImplementations = {
  /** 本地同步 transform 实现；通用 Promise 执行器经异步作者准备接入 */
  transforms?: ApplyTransformsOptions['transformImplementations'];
  /** 本地同步 reducer 实现 */
  statisticsReducers?: ApplyTransformsOptions['statisticsReducerImplementations'];
  /** 本地同步 selector 实现 */
  rowSelectors?: ApplyTransformsOptions['rowSelectorImplementations'];
  /** 本地同步 regression 实现 */
  regressions?: ApplyTransformsOptions['regressionImplementations'];
};

/** `createPlotCompositeDefinitions` 的运行时编译选项 */
export type PlotsLoweringOptions = {
  /** 布局尺寸、字号与边距覆盖 */
  layout?: PlotLayoutOverrides;
  /** 本次运行注入的扩展定义 */
  definitions?: PlotDefinitions;
  /** 本地同步数据计算实现 */
  implementations?: PlotImplementations;
  /**
   * 是否开启来源追踪，开启后写入图层与系列 `meta` 及 `<plotId>.` 前缀内部标识
   * @default false
   */
  provenance?: boolean;
  /**
   * 是否为每个数据项节点写入逐数据项来源 `meta`（需同时开启 `provenance`）
   * @default false
   */
  datumProvenance?: boolean;
  /** 数据项标识字段名，将该字段值绑定为 `<plotId>.datum.<值>` 形式的节点 `id`；缺字段或重复值时报错 */
  datumIdField?: string;
  /** 供 `AnchorId.generator` 引用的运行时标识生成函数表 */
  anchorIdGenerators?: Record<string, AnchorIdGenerator>;
  /** 按数据集引用名配置的逻辑字段到物理数据路径映射表；需配合 `data.model` 使用 */
  datasetFieldMaps?: Record<string, FieldSourcePathMap>;
  /**
   * 是否抽样校验绑定数据的字段缺失与类型兼容性
   * @default false
   */
  validateData?:
    | boolean
    | {
        /**
         * 启用数据校验时检查的最大样本行数
         * @default 100
         */
        sampleRows?: number;
      };
  /**
   * 非法或缺失字段值的处理策略
   * @description `'skip'` 在归一化阶段写入 `NaN` 或 `undefined` 哨兵并由下游跳过非法几何；`'error'` 在变换前对参与字段全量校验并在首个非法或缺失值处报错
   * @default 'skip'
   */
  invalid?: 'skip' | 'error';
  /** 程序化字段解析回调，按字段名覆盖类型或自定义取值；返回 `undefined` 时回退内置类型推断与转换 */
  resolveField?: FieldResolver;
  /**
   * 按图元 `id` 索引的运行时标签文本回调
   * @description 优先级高于字段绑定与固定文本内容，同时适用于附属标签与文本点图元；未命中 `id` 的图元沿用声明式配置
   */
  resolveLabel?: Record<string, LabelResolver>;
  /** 自定义命名配色方案插值器表，供比例尺按名称解析颜色插值函数 */
  colorSchemes?: Record<string, (t: number) => string>;
};

/** 本次下沉使用的布局环境，不写入 Plot IR */
export type PlotLayoutOptions = PlotsLoweringOptions & {
  /** 当前 Core 编译环境的文字测量 */
  textMeasurer: PlotLabelMeasure;
};
