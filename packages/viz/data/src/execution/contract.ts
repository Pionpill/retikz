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

/** 能力预检失败时的结构化诊断条目 */
export type DataTransformDiagnostic = Readonly<{
  /** 出错变换阶段在声明数组中的零基下标；源级失败时省略 */
  operationIndex?: number;
  /** 可定位的参数或依赖路径 */
  path?: string;
  /** 诊断分类码 */
  code: string;
  /** 失败原因说明 */
  message: string;
}>;

/**
 * 变换阶段接收的实际数据输入；原生数据源句柄仅用于首阶段
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type InputDataTransformStage<TSource> =
  | Readonly<{
      /** 首阶段原生数据源输入判别值 */
      kind: 'source';
      /** 仅在首阶段消费的原生数据源句柄 */
      source: TSource;
      /** 输入源已确定的字段模型 */
      model: FieldModel;
    }>
  | Readonly<{
      /** 上游阶段计算结果输入判别值 */
      kind: 'result';
      /** 上一阶段产出的数据行、字段模型及血缘记录 */
      result: DataTransformResult;
    }>;

/**
 * 能力预检阶段使用的输入描述（仅携带源句柄或字段模型，不含实际行数据）
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformInputDescriptor<TSource> =
  | Readonly<{
      /** 原生数据源预检判别值 */
      kind: 'source';
      /** 用于查询外部执行能力的原生源句柄 */
      source: TSource;
      /** 当前阶段可见的字段模型 */
      model: FieldModel;
    }>
  | Readonly<{
      /** 下游结果模型预检判别值 */
      kind: 'result';
      /** 当前阶段预期可见的字段模型 */
      model: FieldModel;
    }>;

/** 整次执行请求固定的溯源与血缘记录要求 */
export type DataTransformExecutionRequirements = Readonly<{
  /** 各阶段是否须保留输入行已有的来源标记 */
  preserveProvenance: boolean;
  /** 可选血缘记录开关、采样预算与事件接收器 */
  lineage?: DataLineageOptions;
}>;

/** 单次变换执行请求的覆盖选项 */
export type DataTransformRequestOptions = Readonly<{
  /** 本次请求的根执行策略覆写 */
  dataExecution?: IRDataExecution;
  /** 是否要求保留本次输入的真实行来源 */
  provenance?: boolean;
  /**
   * 为 `true` 时使用默认血缘配置，传对象时自定义配置；为 `false` 或省略时不记录执行事件
   * @default false
   */
  lineage?: boolean | DataLineageOptions;
  /** 用于中止本次预检与计算的取消信号 */
  signal?: AbortSignal;
}>;

/**
 * 通过预检并绑定至特定语义定义的单阶段计算入口
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformStageImplementation<TSource> = Readonly<{
  /** 该实现所对应的变换语义定义身份 */
  definition: AnyTransformDefinition;
  /** 执行本阶段变换并返回带有完整字段模型的结果 */
  execute: (input: InputDataTransformStage<TSource>) => DataTransformResult | Promise<DataTransformResult>;
}>;

/**
 * 单个变换阶段的能力支持判定结果
 * @description 明确区分“支持/不支持”与能力查询过程中的运行时异常
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformStageSupport<TSource> =
  | Readonly<{
      /** 表示该阶段可由对应实现承接 */
      kind: 'supported';
      /** 通过预检的阶段计算入口 */
      implementation: DataTransformStageImplementation<TSource>;
    }>
  | Readonly<{
      /** 表示该阶段无法由当前入口承接 */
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
 * 创建数据变换执行器时的默认策略与本地/外部实现配置
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformExecutionOptions<TSource> = Readonly<{
  /** 最低优先级的默认执行策略 */
  dataExecution?: IRDataExecution;
  /** 按唯一名称引用的外部执行提供者列表 */
  externalProviders?: ReadonlyArray<DataTransformProviderRegistration<TSource>>;
  /** 额外注册的本地变换计算实现 */
  transformImplementations?: ReadonlyArray<AnyTransformImplementation>;
  /** 额外注册的本地统计归约实现 */
  statisticsReducerImplementations?: ReadonlyArray<AnyStatisticsReducerImplementation>;
  /** 额外注册的本地行选择实现 */
  rowSelectorImplementations?: ReadonlyArray<AnyRowSelectorImplementation>;
  /** 额外注册的本地回归拟合实现 */
  regressionImplementations?: ReadonlyArray<AnyRegressionImplementation>;
  /** 将原生源句柄物化为规范数据结果的回调，仅在全部预检通过后的本地执行阶段调用 */
  materializeSource?: (
    source: TSource,
    model: FieldModel,
    context: Readonly<{
      requirements: DataTransformExecutionRequirements;
      signal?: AbortSignal;
    }>,
  ) => DataTransformResult | Promise<DataTransformResult>;
}>;

/** 绑定到具体输入的单次执行句柄 */
export type DataTransformExecution = Readonly<{
  /** 触发实际计算；单次执行句柄在首次调用即消耗，重复调用将同步抛错 */
  execute: () => DataTransformResult | Promise<DataTransformResult>;
}>;

/**
 * 预检完成后的阶段执行计划，可重复绑定至符合同一模型的实际输入
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformPreparation<TSource> =
  | Readonly<{
      /** 表示全部阶段预检通过、可绑定执行 */
      kind: 'ready';
      /** 将固定计划绑定到实际输入并创建单次执行句柄 */
      bind: (input: InputDataTransformStage<TSource>) => DataTransformExecution;
    }>
  | Readonly<{
      /** 表示存在无法承接的阶段 */
      kind: 'unsupported';
      /** 预检失败的可定位诊断列表 */
      diagnostics: Array<DataTransformDiagnostic>;
    }>;

/**
 * 将能力预检与实际计算分离的数据变换执行器
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataTransformExecutor<TSource> = Readonly<{
  /** 完成各阶段能力预检并固定实现路由；后续 `bind` 与 `execute` 严格按该计划运行 */
  prepare: (
    input: DataTransformInputDescriptor<TSource>,
    resolution: DataTransformResolution,
    options?: DataTransformRequestOptions,
  ) => DataTransformPreparation<TSource> | Promise<DataTransformPreparation<TSource>>;
}>;

/**
 * 宿主向运行时注入的单个命名数据集输入
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataInputBinding<TSource> =
  | Readonly<{
      /** 直接行数据输入判别值 */
      kind: 'rows';
      /** 规范数据行数组 */
      rows: Array<DataRecord>;
    }>
  | Readonly<{
      /** 上游计算结果输入判别值 */
      kind: 'result';
      /** 已完成的数据变换结果及字段模型 */
      result: DataTransformResult;
    }>
  | Readonly<{
      /** 原生数据源句柄输入判别值 */
      kind: 'source';
      /** 交由对应执行器解析的原生数据源句柄 */
      source: TSource;
    }>;

/**
 * 数据集名称到运行时数据输入的映射表
 * @description 仅在运行时向宿主注入行数据、已完成结果或原生源句柄，不进入 JSON IR
 * @template TSource 原生数据源句柄类型，关联数据绑定与执行器支持的源
 */
export type DataInputBindings<TSource> = Readonly<Record<string, DataInputBinding<TSource>>>;
