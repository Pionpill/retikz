import type { JsonValue, ValueOf } from '@retikz/foundation';
import type { output, ZodType } from 'zod';
import { ZodLiteral, ZodObject } from 'zod';

import { RetikzDataError } from '../error';
import type { FieldMeasurementType, FieldModel } from '../model';
import type {
  AnyStatisticsReducerDefinition,
  AnySynchronousStatisticsReducerImplementation,
} from '../operators/reducer';
import type {
  AnyRegressionDefinition,
  AnySynchronousRegressionImplementation,
  RegressionDependency,
} from '../operators/regression';
import type { AnyRowSelectorDefinition, AnySynchronousRowSelectorImplementation } from '../operators/selector';
import type { DataLineageRecorder } from '../provenance';
import type { DataRecord } from '../shared';
import { createTransformSchema } from './factory';
import type { DataTransformDependency } from './plan';
import type { IRDataTransform } from './types';

/** 数据变换的闭合调度阶段 */
export const DataTransformPhase = {
  /** 改变行数或数据粒度（如汇总、分箱、筛选） */
  RowShape: 'row-shape',
  /** 基于现有字段派生新字段 */
  FieldDerive: 'field-derive',
  /** 仅重排行顺序，不改变字段结构 */
  RowOrder: 'row-order',
  /** 依赖前序行或分组累计状态派生字段（如堆叠） */
  CumulativeDerive: 'cumulative-derive',
  /** 对已绑定位置字段做最终微调（如抖动） */
  FieldAdjust: 'field-adjust',
} as const;

/** 数据变换调度阶段取值 */
export type DataTransformPhase = ValueOf<typeof DataTransformPhase>;

/** 数据变换在调度时允许绑定的结构类别 */
export const DataTransformBindingClass = {
  /** 产出或覆盖一个逻辑字段 */
  Field: 'field',
  /** 仅表达有序消费关系，不产出新字段 */
  Order: 'order',
} as const;

/** 数据变换调度结构类别取值 */
export type DataTransformBindingClass = ValueOf<typeof DataTransformBindingClass>;

/** 数据变换对行结构与字段集合的影响类别 */
export const DataTransformFieldEffect = {
  /** 保留现有行与字段，仅新增或覆盖输出字段 */
  Preserve: 'preserve',
  /** 替换原有行结构与字段集合 */
  Replace: 'replace',
  /** 仅重排行顺序，保留全部字段 */
  Reorder: 'reorder',
} as const;

/** 数据变换字段影响取值 */
export type DataTransformFieldEffect = ValueOf<typeof DataTransformFieldEffect>;

/** 变换定义声明的固定调度元信息，供上层宿主自动编排顺序 */
export type DataTransformSchedule = Readonly<{
  /** 所属调度阶段 */
  phase: DataTransformPhase;
  /** 允许的绑定类别 */
  bindingClass: DataTransformBindingClass;
  /** 对行结构与字段集合的影响类别 */
  fieldEffect: DataTransformFieldEffect;
}>;

/** 单个变换输出字段的运行时类型描述 */
export type DataTransformOutputDescriptor = Readonly<{
  /** 产出的逻辑字段名 */
  field: string;
  /** 固定测量类型，或声明继承当前视图中另一个已有字段的类型 */
  type?:
    | FieldMeasurementType
    | Readonly<{
        /** 继承其测量类型的已有输入字段名 */
        from: string;
      }>;
}>;

/** 变换操作对当前字段模型的完整影响 */
export type DataTransformOutputModel =
  | Readonly<{
      /** 保留当前字段模型，并新增或覆盖 `outputs` 列出的字段 */
      kind: 'preserve';
      /** 本次变换新增或覆盖的字段列表 */
      outputs: Array<DataTransformOutputDescriptor>;
    }>
  | Readonly<{
      /** 丢弃原有字段模型，按 `fields` 完整重建输出字段集合 */
      kind: 'replace';
      /** 变换完成后保留的全部字段列表 */
      fields: Array<DataTransformOutputDescriptor>;
    }>;

/**
 * 变换计算函数可访问的运行时上下文
 * @description 提供行级/组级来源标记的读写方法，以及本次运行的算子注册表与血缘记录器。保行数变换通常浅拷贝行对象即可保留 `SOURCE_INDEX`；改行数变换若一条输出行对应多条源行，应通过 `groupProvenance` 挂载组级来源
 */
export type TransformContext = {
  /** 当前阶段已解析好的回归依赖列表 */
  regressionDependencies?: ReadonlyArray<RegressionDependency>;
  /** 读取单行来源下标；未开启来源追踪或该行未打标记时返回 `undefined` */
  readSourceIndex: (row: DataRecord) => number | undefined;
  /** 读取组级来源下标集合；分箱、汇总或自定义改行数变换的输出行可能携带 */
  readSourceIndices: (row: DataRecord) => Array<number> | undefined;
  /** 为改行数变换的输出行挂载组级来源下标；成员行均无标记时原样返回 */
  groupProvenance: (out: DataRecord, members: Array<DataRecord>) => DataRecord;
  /** 本次运行的回归方法定义注册表 */
  regressionRegistry?: ReadonlyMap<string, AnyRegressionDefinition>;
  /** 统计归约定义注册表；省略时使用内置归约定义 */
  statisticsReducerRegistry?: ReadonlyMap<string, AnyStatisticsReducerDefinition>;
  /** 行选择器定义注册表；省略时使用内置选择器定义 */
  rowSelectorRegistry?: ReadonlyMap<string, AnyRowSelectorDefinition>;
  /** 数据血缘记录器；省略时不记录变换、归约或选择事件 */
  lineage?: DataLineageRecorder;
  /** 本次运行的同步变换计算实现注册表 */
  transformImplementationRegistry?: ReadonlyMap<string, AnySynchronousTransformImplementation>;
  /** 本次运行的同步统计归约实现注册表 */
  statisticsReducerImplementationRegistry?: ReadonlyMap<string, AnySynchronousStatisticsReducerImplementation>;
  /** 本次运行的同步行选择器实现注册表 */
  rowSelectorImplementationRegistry?: ReadonlyMap<string, AnySynchronousRowSelectorImplementation>;
  /** 本次运行的同步回归实现注册表 */
  regressionImplementationRegistry?: ReadonlyMap<string, AnySynchronousRegressionImplementation>;
};

/** 语义分析阶段使用的只读上下文，不读取行数据也不执行计算 */
export type TransformSemanticContext = Readonly<{
  /** 当前阶段可见的完整字段模型 */
  model: FieldModel;
  /** 统计归约语义定义注册表 */
  statisticsReducerRegistry?: ReadonlyMap<string, AnyStatisticsReducerDefinition>;
  /** 行选择器语义定义注册表 */
  rowSelectorRegistry?: ReadonlyMap<string, AnyRowSelectorDefinition>;
  /** 回归方法语义定义注册表 */
  regressionRegistry?: ReadonlyMap<string, AnyRegressionDefinition>;
}>;

/**
 * 数据变换的运行时语义定义
 * @description 描述参数校验、输入输出字段与统计依赖；定义对象仅在运行时注册使用，JSON IR 只保存 `{ kind, params }` 形态的 `IRDataTransform`
 * @template TTransform schema 校验后用于字段分析、依赖声明和执行的数据变换类型
 */
export type TransformDefinition<TTransform extends IRDataTransform = IRDataTransform> = {
  /** 完整变换操作 schema，必须包含非空 `kind` 字面量作为注册键 */
  schema: ZodType<TTransform>;
  /** 声明该变换读取的输入字段名，参与严格模型校验 */
  inputFields?: (operation: TTransform, context: TransformSemanticContext) => Array<string>;
  /** 声明该变换对字段模型的完整影响；无确定类型证据的输出可省略字段 `type` */
  outputModel: (operation: TTransform, context: TransformSemanticContext) => DataTransformOutputModel;
  /** 校验字段模型与参数之间的领域约束，不满足时抛出 `RetikzDataError` */
  validate?: (operation: TTransform, context: TransformSemanticContext) => void;
  /** 声明当前操作间接依赖的归约、行选择或回归算子 */
  dependencies?: (operation: TTransform, context: TransformSemanticContext) => Array<DataTransformDependency>;
  /** 可选调度元信息，供上层宿主自动排序变换阶段 */
  schedule?: DataTransformSchedule;
};

/**
 * 调用 `defineTransform` 时传入的变换作者配置
 * @description 只需提供 `kind` 与参数 `paramsSchema`，完整 `{ kind, params }` schema 会由统一工厂自动组装
 * @template TKind 变换操作的固定注册名称
 * @template TParamsSchema 参数对象的输入与解析契约，决定回调中 `params` 的类型
 */
export type InputTransformDefinition<
  TKind extends string,
  TParamsSchema extends ZodType<Record<string, JsonValue>, Record<string, JsonValue>>,
> = Omit<TransformDefinition<{ kind: TKind; params: output<TParamsSchema> }>, 'schema'> & {
  /** 变换注册名称 */
  kind: TKind;
  /** 变换参数的持久化 schema，可包含默认值及跨字段约束 */
  paramsSchema: TParamsSchema;
};

/**
 * 组装数据变换语义定义，自动构建 `{ kind, params }` schema 并保留参数类型关联
 * @template TKind 变换操作的固定注册名称
 * @template TParamsSchema 参数对象的输入与解析契约，决定回调中 `params` 的类型
 * @param def 名称、参数 schema 与字段语义回调；不会自动注册
 * @returns 带完整操作 schema 的 `TransformDefinition`
 * @example
 * ```ts
 * import { z } from 'zod';
 * import { defineTransform, FieldMeasurementType } from '@retikz/data';
 *
 * const doubleField = defineTransform({
 *   kind: 'double',
 *   paramsSchema: z.strictObject({ field: z.string(), as: z.string() }),
 *   inputFields: op => [op.params.field],
 *   outputModel: op => ({
 *     kind: 'preserve',
 *     outputs: [{ field: op.params.as, type: FieldMeasurementType.Continuous }],
 *   }),
 * });
 * ```
 */
export const defineTransform = <
  const TKind extends string,
  TParamsSchema extends ZodType<Record<string, JsonValue>, Record<string, JsonValue>>,
>(
  def: InputTransformDefinition<TKind, TParamsSchema>,
) => {
  const { kind, paramsSchema, ...semantics } = def;
  return { ...semantics, schema: createTransformSchema(kind, paramsSchema) };
};

/**
 * 注册表存放异构变换定义时使用的擦除类型
 * @description 调用语义回调前必须先用对应 `schema` 解析操作参数
 */
export type AnyTransformDefinition = Omit<
  TransformDefinition<IRDataTransform>,
  'schema' | 'inputFields' | 'outputModel' | 'validate' | 'dependencies'
> & {
  /** 用于提取 `kind` 并解析变换参数的 schema */
  schema: ZodType<IRDataTransform>;
  /** 声明读取的输入字段；调用前须用 `schema` 解析参数 */
  inputFields?: (operation: never, context: TransformSemanticContext) => Array<string>;
  /** 声明对字段模型的完整影响；调用前须用 `schema` 解析参数 */
  outputModel: (operation: never, context: TransformSemanticContext) => DataTransformOutputModel;
  /** 校验字段模型与参数的领域约束；调用前须用 `schema` 解析参数 */
  validate?: (operation: never, context: TransformSemanticContext) => void;
  /** 声明间接统计依赖；调用前须用 `schema` 解析参数 */
  dependencies?: (operation: never, context: TransformSemanticContext) => Array<DataTransformDependency>;
};

/**
 * 数据变换的独立计算实现
 * @template TTransform schema 校验后用于字段分析、依赖声明和执行的数据变换类型
 * @template TResult 变换计算返回的数据行数组或其 Promise 类型
 */
export type TransformImplementation<
  TTransform extends IRDataTransform = IRDataTransform,
  TResult extends Array<DataRecord> | Promise<Array<DataRecord>> = Array<DataRecord> | Promise<Array<DataRecord>>,
> = Readonly<{
  /** 关联的变换语义定义 */
  definition: TransformDefinition<TTransform>;
  /** 对规范化数据行执行变换，不修改操作声明对象 */
  apply: (rows: Array<DataRecord>, operation: TTransform, context: TransformContext) => TResult;
}>;

/**
 * 定义数据变换的计算实现，保留语义定义与 `apply` 参数之间的类型关联
 * @template TTransform schema 校验后用于字段分析、依赖声明和执行的数据变换类型
 * @template TResult 变换计算返回的数据行数组或其 Promise 类型
 * @param implementation 变换计算实现；不会自动注册
 * @returns 原样返回传入的实现对象
 */
export const defineTransformImplementation = <
  TTransform extends IRDataTransform,
  TResult extends Array<DataRecord> | Promise<Array<DataRecord>>,
>(
  implementation: TransformImplementation<TTransform, TResult>,
): TransformImplementation<TTransform, TResult> => implementation;

/** 注册表存放异构变换计算实现时使用的类型 */
export type AnyTransformImplementation = Readonly<{
  /** 关联的变换语义定义 */
  definition: AnyTransformDefinition;
  /** 对已解析参数执行变换计算 */
  apply: (
    rows: Array<DataRecord>,
    operation: never,
    context: TransformContext,
  ) => Array<DataRecord> | Promise<Array<DataRecord>>;
}>;

/** 仅允许同步返回的数据变换计算实现 */
export type AnySynchronousTransformImplementation = Readonly<Omit<AnyTransformImplementation, 'apply'>> &
  Readonly<{
    /** 同步执行变换计算，不返回 Promise */
    apply: (rows: Array<DataRecord>, operation: never, context: TransformContext) => Array<DataRecord>;
  }>;

/**
 * 从数据变换定义的 schema 中提取唯一注册键
 * @description schema 必须是对象，且 `kind` 字段必须声明为非空字符串字面量
 * @param schema 变换定义的对象 schema
 * @returns `kind` 字面量对应的字符串值
 * @throws {RetikzDataError} `schema` 不是对象，或 `kind` 不是非空字符串字面量
 */
export const extractTransformKind = (schema: ZodType): string => {
  if (!(schema instanceof ZodObject)) {
    throw new RetikzDataError('data: transform registration schema must be a ZodObject with a literal kind field');
  }

  const kindSchema = schema.shape.kind;
  if (!(kindSchema instanceof ZodLiteral) || typeof kindSchema.value !== 'string' || kindSchema.value.length === 0) {
    throw new RetikzDataError('data: transform registration schema must declare kind as a non-empty z.literal string');
  }

  return kindSchema.value;
};
