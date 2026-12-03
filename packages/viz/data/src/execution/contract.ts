import type { FieldModel, DataTransformResult } from '../model';
import type { AnyStatisticsReducerImplementation } from '../operators/reducer';
import type { AnyRegressionImplementation } from '../operators/regression';
import type { AnyRowSelectorImplementation } from '../operators/selector';
import type { DataLineageOptions } from '../provenance';
import type { DataRecord } from '../shared';
import type {
  AnyTransformDefinition,
  AnyTransformImplementation,
  DataTransformResolution,
  DataTransformStage,
  IRDataExecution,
} from '../transform';

/** 预检失败的可定位诊断 */
export type DataTransformDiagnostic = Readonly<{
  /** 零基声明下标；源级失败可省略 */
  operationIndex?: number;
  /** 可用的参数或依赖位置 */
  path?: string;
  /** 稳定诊断分类 */
  code: string;
  /** 失败原因 */
  message: string;
}>;

/**
 * 实际阶段输入；原生源仅用于第一阶段
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type InputDataTransformStage<TSource> =
  | Readonly<{
      /** 区分首阶段原生源和前一阶段计算结果 */
      kind: 'source';
      /** 只供首阶段消费的原生数据源句柄 */
      source: TSource;
      /** 输入源已确定的字段模型 */
      model: FieldModel;
    }>
  | Readonly<{
      /** 区分首阶段原生源和前一阶段计算结果 */
      kind: 'result';
      /** 前一阶段实际生成的数据行、模型及来源记录 */
      result: DataTransformResult;
    }>;

/**
 * 模型预检输入；下游结果尚未生成时不需提供假 rows
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformInputDescriptor<TSource> =
  | Readonly<{
      /** 区分原生源预检与下游结果模型预检 */
      kind: 'source';
      /** 用于查询执行能力的原生源句柄，不在预检中读取行 */
      source: TSource;
      /** 当前阶段预期可见的字段模型 */
      model: FieldModel;
    }>
  | Readonly<{
      /** 区分原生源预检与下游结果模型预检 */
      kind: 'result';
      /** 当前阶段预期可见的字段模型 */
      model: FieldModel;
    }>;

/** 整次请求固定的来源与事件保留要求 */
export type DataTransformExecutionRequirements = Readonly<{
  /** 各阶段是否必须保留本次输入已有的真实来源 */
  preserveProvenance: boolean;
  /** 可选事件开关、采样预算与 sink */
  lineage?: DataLineageOptions;
}>;

/** 单次调用的宿主配置；不改变执行器默认值 */
export type DataTransformRequestOptions = Readonly<{
  /** 宿主根执行配置 */
  dataExecution?: IRDataExecution;
  /** 请求保留本次输入真实来源 */
  provenance?: boolean;
  /**
   * true 使用默认事件配置，对象自定义配置；false 或省略时不追加记录
   * @default false
   */
  lineage?: boolean | DataLineageOptions;
  /** 请求取消信号 */
  signal?: AbortSignal;
}>;

/**
 * 引用相同语义 Definition 的阶段计算入口
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformStageImplementation<TSource> = Readonly<{
  /** 经过 adapter 明确适配的语义身份 */
  definition: AnyTransformDefinition;
  /** 消费本次实际输入，不重新查询原始 source */
  execute: (input: InputDataTransformStage<TSource>) => DataTransformResult | Promise<DataTransformResult>;
}>;

/**
 * 单个变换阶段的能力支持判定结果
 * @description 明确区分“支持/不支持”与能力查询过程中的运行时异常
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformStageSupport<TSource> =
  | Readonly<{
      /** 能力支持判别值，表示该阶段可由对应实现执行 */
      kind: 'supported';
      /** 通过预检的阶段计算入口 */
      implementation: DataTransformStageImplementation<TSource>;
    }>
  | Readonly<{
      /** 能力支持判别值，表示该阶段无法由当前入口执行 */
      kind: 'unsupported';
      /** 无法支持该阶段的可定位诊断原因 */
      diagnostics: Array<DataTransformDiagnostic>;
    }>;

/**
 * 外部计算引擎的能力匹配提供者
 * @description 仅根据字段模型和源句柄判断能否承接某变换阶段，不在预检期间搬运或计算行数据
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformImplementationProvider<TSource> = Readonly<{
  /** 根据阶段参数、统计依赖、输入形态与来源要求返回支持判定结果 */
  resolve: (
    stage: DataTransformStage,
    context: Readonly<{
      operationIndex: number;
      input: DataTransformInputDescriptor<TSource>;
      requirements: DataTransformExecutionRequirements;
      signal?: AbortSignal;
    }>,
  ) => DataTransformStageSupport<TSource> | Promise<DataTransformStageSupport<TSource>>;
}>;

/**
 * 具名外部执行提供者注册项
 * @description 仅完成注册映射，不会自动启用外部执行模式；需配合 `IRDataExecution` 使用
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformProviderRegistration<TSource> = Readonly<{
  /** 执行配置 `dataExecution.external` 中引用的唯一名称 */
  name: string;
  /** 负责能力预检与阶段计算的外部提供者 */
  provider: DataTransformImplementationProvider<TSource>;
}>;

/**
 * 有作用域的执行器默认值与本地/外部计算实现
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformExecutionOptions<TSource> = Readonly<{
  /** 最低优先级的执行配置 */
  dataExecution?: IRDataExecution;
  /** 按唯一名称引用的外部入口 */
  externalProviders?: ReadonlyArray<DataTransformProviderRegistration<TSource>>;
  /** 显式本地 transform 计算 */
  transformImplementations?: ReadonlyArray<AnyTransformImplementation>;
  /** 显式本地统计计算 */
  statisticsReducerImplementations?: ReadonlyArray<AnyStatisticsReducerImplementation>;
  /** 显式本地选择计算 */
  rowSelectorImplementations?: ReadonlyArray<AnyRowSelectorImplementation>;
  /** 显式本地拟合计算 */
  regressionImplementations?: ReadonlyArray<AnyRegressionImplementation>;
  /** 明确授权的规范源物化；只在全部预检完成后调用 */
  materializeSource?: (
    source: TSource,
    model: FieldModel,
    context: Readonly<{
      requirements: DataTransformExecutionRequirements;
      signal?: AbortSignal;
    }>,
  ) => DataTransformResult | Promise<DataTransformResult>;
}>;

/** 一个真实输入的单次执行权 */
export type DataTransformExecution = Readonly<{
  /** 第一次调用即消耗；等待、成功、失败或取消后均不可再次调用 */
  execute: () => DataTransformResult | Promise<DataTransformResult>;
}>;

/**
 * 本请求固定的模型计划，可绑定尚未生成的不同分区
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformPreparation<TSource> =
  | Readonly<{
      /** 完整模型计划准备成功或不支持的判别值 */
      kind: 'ready';
      /** 把固定模型计划绑定到一个实际输入，创建单次执行权 */
      bind: (input: InputDataTransformStage<TSource>) => DataTransformExecution;
    }>
  | Readonly<{
      /** 完整模型计划准备成功或不支持的判别值 */
      kind: 'unsupported';
      /** 模型计划无法完成时的可定位诊断 */
      diagnostics: Array<DataTransformDiagnostic>;
    }>;

/**
 * 模型预检与实际计算绑定分离的执行器
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformExecutor<TSource> = Readonly<{
  /** 固定全部阶段选择；bind/execute 不重新路由 */
  prepare: (
    input: DataTransformInputDescriptor<TSource>,
    resolution: DataTransformResolution,
    options?: DataTransformRequestOptions,
  ) => DataTransformPreparation<TSource> | Promise<DataTransformPreparation<TSource>>;
}>;

/**
 * 宿主数据引用的真实 runtime 输入
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataInputBinding<TSource> =
  | Readonly<{
      /** 区分直接行数据、已完成结果与原生源绑定 */
      kind: 'rows';
      /** 直接提供的规范数据行 */
      rows: Array<DataRecord>;
    }>
  | Readonly<{
      /** 区分直接行数据、已完成结果与原生源绑定 */
      kind: 'result';
      /** 已完成的数据变换结果及字段模型 */
      result: DataTransformResult;
    }>
  | Readonly<{
      /** 区分直接行数据、已完成结果与原生源绑定 */
      kind: 'source';
      /** 交由相应执行器解释的原生数据源句柄 */
      source: TSource;
    }>;

/**
 * 数据集名称到运行时数据输入的映射表
 * @description 仅在运行时向宿主注入行数据、已完成结果或原生源句柄，不进入 JSON IR
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataInputBindings<TSource> = Readonly<Record<string, DataInputBinding<TSource>>>;
