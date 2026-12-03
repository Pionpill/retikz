import type { ValueOf } from '@retikz/foundation';

import type { IRDataReducerOperation } from '../operators/reducer';
import type { IRDataSelectorOperation } from '../operators/selector';
import type { DataRecord } from '../shared';
import type { IRDataTransform } from '../transform';

/** 数据来源索引的记录模式 */
export const DataSourceIdentityMode = {
  /** 仅记录来源总数与受上限限制的前缀索引 */
  Summary: 'summary',
  /** 保留完整的来源索引列表，仅在显式开启时生效 */
  Full: 'full',
} as const;

/** 数据来源索引的记录模式取值 */
export type DataSourceIdentityMode = ValueOf<typeof DataSourceIdentityMode>;

/** 数据来源索引记录选项 */
export type DataSourceIdentityOptions = {
  /**
   * 来源索引记录模式；`summary` 仅保留总数与前 `maxIndices` 个索引，`full` 记录全部索引
   * @default 'summary'
   */
  mode?: DataSourceIdentityMode;
  /**
   * `summary` 模式下最多保留的来源索引数量，必须为正整数
   * @default 20
   */
  maxIndices?: number;
};

/** 记录行值样本的安全白名单配置 */
export type DataValueSampleOptions = {
  /** 最多记录的样本行数，必须为正整数 */
  maxRows: number;
  /** 允许记录值的字段白名单，必须非空，禁止省略后记录整行 */
  fields: Array<string>;
};

/** 数据来源索引摘要 */
export type DataSourceIdentity = {
  /** 当前摘要使用的记录模式 */
  mode: DataSourceIdentityMode;
  /** 来源索引总数 */
  count: number;
  /** 记录到的来源索引；`summary` 模式为截断后的前缀，`full` 模式为完整列表 */
  indices: Array<number>;
  /** `summary` 模式下是否因超过 `maxIndices` 而被截断 */
  truncated: boolean;
};

/** 原始输入数据来源事件 */
export type DataLineageSourceEvent = {
  /** 事件种类标识 */
  kind: 'source';
  /** 输入数据行数 */
  rowCount: number;
  /** 输入行的来源索引摘要 */
  sourceIdentity?: DataSourceIdentity;
};

/** 单步数据变换摘要事件 */
export type DataLineageTransformStepEvent = {
  /** 事件种类标识 */
  kind: 'transformStep';
  /** 当前变换在声明数组中的零基下标 */
  operationIndex: number;
  /** 变换操作类型名称 */
  operationKind: string;
  /** 变换前的行数 */
  inputRowCount: number;
  /** 变换后的行数 */
  outputRowCount: number;
  /** 变换声明读取的输入字段列表 */
  inputFields: Array<string>;
  /** 变换声明产出的输出字段列表 */
  outputFields: Array<string>;
  /** 输入行的来源索引摘要 */
  inputSourceIdentity?: DataSourceIdentity;
  /** 输出行的来源索引摘要 */
  outputSourceIdentity?: DataSourceIdentity;
};

/** 变换字段读写流向事件 */
export type DataLineageFieldFlowEvent = {
  /** 事件种类标识 */
  kind: 'fieldFlow';
  /** 当前变换在声明数组中的零基下标 */
  operationIndex: number;
  /** 变换操作类型名称 */
  operationKind: string;
  /** 变换声明读取的输入字段列表 */
  inputFields: Array<string>;
  /** 变换声明产出的输出字段列表 */
  outputFields: Array<string>;
};

/** 统计归约操作摘要事件 */
export type DataLineageReducerEvent = {
  /** 事件种类标识 */
  kind: 'reducerOperation';
  /** 归约操作类型名称 */
  operationKind: string;
  /** 归约操作的可序列化配置摘要，不包含具体行值 */
  operation: IRDataReducerOperation;
  /** 归约声明读取的输入字段列表 */
  inputFields: Array<string>;
  /** 归约声明产出的输出字段列表 */
  outputFields: Array<string>;
  /** 本次归约消费的行数 */
  rowCount: number;
  /** 输入行的来源索引摘要 */
  sourceIdentity?: DataSourceIdentity;
  /** 计算详情样本，仅在开启 `calculationDetails` 时存在 */
  detailRows?: Array<DataRecord>;
};

/** 行选择器操作摘要事件 */
export type DataLineageSelectorEvent = {
  /** 事件种类标识 */
  kind: 'selectorOperation';
  /** 选择器操作类型名称 */
  operationKind: string;
  /** 选择器操作的可序列化配置摘要，不包含具体行值 */
  operation: IRDataSelectorOperation;
  /** 选择器声明读取的输入字段列表 */
  inputFields: Array<string>;
  /** 本次选择消费的候选行数 */
  rowCount: number;
  /** 候选行的来源索引摘要 */
  sourceIdentity?: DataSourceIdentity;
  /** 被选中行的来源索引摘要 */
  selectedSourceIdentity?: DataSourceIdentity;
  /** 计算详情样本，仅在开启 `calculationDetails` 时存在 */
  detailRows?: Array<DataRecord>;
};

/** 变换前后的行值样本事件 */
export type DataLineageSampleEvent = {
  /** 事件种类标识 */
  kind: 'rowSample';
  /** 当前变换在声明数组中的零基下标 */
  operationIndex: number;
  /** 变换操作类型名称 */
  operationKind: string;
  /** 样本采集时机：变换输入前或输出后 */
  phase: 'input' | 'output';
  /** 按白名单字段和行数上限裁剪后的样本行 */
  rows: Array<DataRecord>;
};

/** 数据血缘事件联合类型 */
export type DataLineageEvent =
  | DataLineageSourceEvent
  | DataLineageTransformStepEvent
  | DataLineageFieldFlowEvent
  | DataLineageReducerEvent
  | DataLineageSelectorEvent
  | DataLineageSampleEvent;

/**
 * 数据血缘事件流式消费回调
 * @param event 本次产生的数据血缘事件
 * @returns 返回值会被忽略，不影响数据变换执行结果
 */
export type DataLineageSink = (event: DataLineageEvent) => void;

/** 数据血缘记录的运行时配置 */
export type DataLineageOptions = {
  /**
   * 是否记录行来源索引；传 `true` 时使用默认摘要配置
   * @default { mode: 'summary', maxIndices: 20 }
   */
  sourceIdentity?: boolean | DataSourceIdentityOptions;
  /**
   * 是否记录每步变换的顺序、类型、输入输出行数与字段
   * @default true
   */
  transformSteps?: boolean;
  /**
   * 是否记录字段级别的读取与产出关系
   * @default false
   */
  fieldFlow?: boolean;
  /**
   * 是否记录统计归约操作的类型与字段摘要（不记录具体行值）
   * @default false
   */
  reducerOperations?: boolean;
  /**
   * 是否记录行选择器的类型、选项与被选行来源摘要（不记录候选排名）
   * @default false
   */
  selectorOperations?: boolean;
  /**
   * 是否记录变换前后的行值样本；开启时必须通过白名单显式限制行数和字段
   * @default false
   */
  rowSamples?: false | DataValueSampleOptions;
  /**
   * 是否记录归约输入值或选择器候选详情；开启时必须通过白名单显式限制行数和字段
   * @default false
   */
  calculationDetails?: false | DataValueSampleOptions;
  /** 流式接收血缘事件的回调函数 */
  sink?: DataLineageSink;
  /**
   * 配置了 `sink` 时是否仍在返回结果中保留 `events` 数组；未设置 `sink` 时始终保留
   * @default options.sink === undefined
   */
  retainEvents?: boolean;
};

/** 记录单步变换事件时的输入数据 */
export type InputDataLineageTransformStep = {
  /** 当前变换在声明数组中的零基下标 */
  operationIndex: number;
  /** 本次执行的变换操作声明 */
  operation: IRDataTransform;
  /** 变换前的输入行 */
  inputRows: Array<DataRecord>;
  /** 变换后的输出行 */
  outputRows: Array<DataRecord>;
  /** 变换声明读取的输入字段列表 */
  inputFields: Array<string>;
  /** 变换声明产出的输出字段列表 */
  outputFields: Array<string>;
};

/** 记录统计归约事件时的输入数据 */
export type InputDataLineageReducer = {
  /** 本次执行的归约操作声明 */
  operation: IRDataReducerOperation;
  /** 本次归约消费的数据行 */
  rows: Array<DataRecord>;
  /** 归约声明读取的输入字段列表 */
  inputFields: Array<string>;
  /** 归约声明产出的输出字段列表 */
  outputFields: Array<string>;
};

/** 记录行选择器事件时的输入数据 */
export type InputDataLineageSelector = {
  /** 本次执行的选择操作声明 */
  operation: IRDataSelectorOperation;
  /** 本次选择消费的候选数据行 */
  rows: Array<DataRecord>;
  /** 最终被选中的数据行 */
  selectedRows: Array<DataRecord>;
  /** 选择器声明读取的输入字段列表 */
  inputFields: Array<string>;
};

/** 数据血缘记录器，供变换流程与算子写入执行事件 */
export type DataLineageRecorder = {
  /** 记录原始输入数据的行数与来源摘要 */
  recordSource: (rows: Array<DataRecord>) => void;
  /** 记录单步数据变换及其字段流与行样本 */
  recordTransformStep: (input: InputDataLineageTransformStep) => void;
  /** 记录单次统计归约操作 */
  recordReducerOperation: (input: InputDataLineageReducer) => void;
  /** 记录单次行选择操作 */
  recordSelectorOperation: (input: InputDataLineageSelector) => void;
};

/** 单次运行的血缘事件收集结果 */
export type DataLineageRun = {
  /** 本次运行期间保留下来的血缘事件列表 */
  events: Array<DataLineageEvent>;
};
