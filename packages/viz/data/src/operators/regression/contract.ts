import type { ZodType } from 'zod';
import { ZodLiteral, ZodObject } from 'zod';

import { RetikzDataError } from '../../error';
import type { IRRegressionMethod } from './schema';

/** 单条有限数值回归观测点 */
export type RegressionPair = Readonly<{
  /** 自变量值 */
  x: number;
  /** 因变量值 */
  y: number;
}>;

/** 运行时回归拟合模型 */
export type RegressionModel = Readonly<{
  /**
   * 根据自变量 `x` 预测数据空间中的因变量值
   * @param x 输入自变量
   * @returns 对应的预测因变量值
   */
  predict: (x: number) => number;
}>;

/** 单组回归拟合请求的附加选项 */
export type RegressionFitOptions = Readonly<{
  /** 当前分组最终采用的预测区间 `[min, max]` */
  extent?: readonly [number, number];
}>;

/**
 * 组合回归拟合的运行时上下文，供方法按声明顺序调用子依赖模型
 * @template TModel 依赖拟合回调的返回类型；默认允许同步或异步模型，同步执行入口会收窄为 `RegressionModel`
 */
export type RegressionFitContext<TModel = RegressionModel | Promise<RegressionModel>> = RegressionFitOptions &
  Readonly<{
    /** 按 `definition.dependencies` 中的顺序拟合指定下标的子依赖，自动继承当前预测域 */
    fitRegression: (index: number, pairs: ReadonlyArray<RegressionPair>) => TModel;
  }>;

/** 回归注册表保存的参数类型擦除定义，调用前须先经自身 `schema` 校验 */
export type AnyRegressionDefinition = {
  /** 精确参数校验 Schema */
  schema: ZodType;
  /** 根据已校验参数声明有序子回归依赖 */
  dependencies?: (operation: never) => ReadonlyArray<IRRegressionMethod>;
  /** 校验预测区间是否满足当前回归方法的定义域约束 */
  validateExtent?: (operation: never, extent: readonly [number, number]) => void;
};

/** 回归方法的静默依赖树（不含运行时执行状态） */
export type RegressionDependency = Readonly<{
  /** 数据计算依赖类别 */
  type: 'regression';
  /** 经 Schema 精确解析后的回归方法声明 */
  operation: IRRegressionMethod;
  /** 命中的回归方法语义定义 */
  definition: AnyRegressionDefinition;
  /** 按候选顺序排列的传递子依赖 */
  dependencies: ReadonlyArray<RegressionDependency>;
}>;

/**
 * 内置与自定义回归方法共用的语义定义契约
 * @template TSource 回归方法 Schema 接受的原始声明类型
 * @template TOperation Schema 解析后传给依赖声明与预测域校验回调的参数类型，默认与 `TSource` 一致
 */
export type RegressionDefinition<TSource extends IRRegressionMethod = IRRegressionMethod, TOperation = TSource> = {
  /** 精确参数 Schema，其 `kind` 字段须为非空字符串字面量 */
  schema: ZodType<TOperation, TSource>;
  /** 根据已校验参数声明所需的有序子回归依赖 */
  dependencies?: (operation: TOperation) => ReadonlyArray<IRRegressionMethod>;
  /** 校验预测区间是否满足方法专有定义域约束 */
  validateExtent?: (operation: TOperation, extent: readonly [number, number]) => void;
};

/**
 * 声明回归方法语义定义，保留 Schema 与回调之间的参数类型推导
 * @template TSource 回归方法 Schema 接受的原始声明类型
 * @template TOperation Schema 解析后的参数类型，默认与 `TSource` 一致
 * @param definition 回归方法语义定义
 * @returns 原样返回传入的定义对象
 */
export const defineRegression = <TSource extends IRRegressionMethod, TOperation = TSource>(
  definition: RegressionDefinition<TSource, TOperation>,
): RegressionDefinition<TSource, TOperation> => definition;

/** 同步回归拟合回调，子依赖回调只返回同步模型 */
type SynchronousRegressionFit<TOperation> = (
  pairs: ReadonlyArray<RegressionPair>,
  operation: TOperation,
  context: RegressionFitContext<RegressionModel>,
) => RegressionModel;

/** 异步回归拟合回调，支持等待异步子依赖模型 */
type AsynchronousRegressionFit<TOperation> = (
  pairs: ReadonlyArray<RegressionPair>,
  operation: TOperation,
  context: RegressionFitContext,
) => RegressionModel | Promise<RegressionModel>;

/** 回归计算能力联合：须至少提供同步 `fit` 或异步 `fitAsync` 之一 */
type RegressionComputation<TOperation> =
  | Readonly<{
      /** 同步拟合入口；启用时整棵依赖树须具备同步实现 */
      fit: SynchronousRegressionFit<TOperation>;
      /** 可选异步拟合入口；省略时异步执行器复用同步实现 */
      fitAsync?: AsynchronousRegressionFit<TOperation>;
    }>
  | Readonly<{
      /** 可选同步拟合入口；省略时不可用于同步执行入口 */
      fit?: SynchronousRegressionFit<TOperation>;
      /** 异步拟合入口，可组合同步或异步子依赖 */
      fitAsync: AsynchronousRegressionFit<TOperation>;
    }>;

/**
 * 绑定指定回归语义定义的计算实现，显式声明同步或异步能力
 * @template TSource 回归方法 Schema 接受的原始声明类型
 * @template TOperation Schema 解析后的参数类型，默认与 `TSource` 一致
 */
export type RegressionImplementation<
  TSource extends IRRegressionMethod = IRRegressionMethod,
  TOperation = TSource,
> = Readonly<{
  /** 对应的回归语义定义身份 */
  definition: RegressionDefinition<TSource, TOperation>;
}> &
  RegressionComputation<TOperation>;

/**
 * 声明具备同步拟合能力的回归计算实现，保留精确参数类型关联
 * @template TSource 回归方法 Schema 接受的原始声明类型
 * @template TOperation Schema 解析后的参数类型
 * @param implementation 包含同步 `fit` 入口的回归实现
 * @returns 原样返回传入的实现对象
 */
export function defineRegressionImplementation<TSource extends IRRegressionMethod, TOperation>(
  implementation: RegressionImplementation<TSource, TOperation> & { fit: SynchronousRegressionFit<TOperation> },
): RegressionImplementation<TSource, TOperation> & { fit: SynchronousRegressionFit<TOperation> };
/**
 * 声明回归计算实现，保留异步或混合入口的精确参数类型关联
 * @template TSource 回归方法 Schema 接受的原始声明类型
 * @template TOperation Schema 解析后的参数类型
 * @param implementation 回归计算实现
 * @returns 原样返回传入的实现对象
 */
export function defineRegressionImplementation<TSource extends IRRegressionMethod, TOperation>(
  implementation: RegressionImplementation<TSource, TOperation>,
): RegressionImplementation<TSource, TOperation>;
export function defineRegressionImplementation<TSource extends IRRegressionMethod, TOperation>(
  implementation: RegressionImplementation<TSource, TOperation>,
): RegressionImplementation<TSource, TOperation> {
  return implementation;
}

/** 回归实现注册表保存的参数擦除条目 */
export type AnyRegressionImplementation = Readonly<{
  /** 对应的回归语义定义身份 */
  definition: AnyRegressionDefinition;
}> &
  RegressionComputation<never>;

/** 同步执行入口要求的回归计算实现，必须显式提供 `fit` */
export type AnySynchronousRegressionImplementation = Readonly<{
  /** 对应的回归语义定义身份 */
  definition: AnyRegressionDefinition;
  /** 同步拟合入口 */
  fit: SynchronousRegressionFit<never>;
  /** 可选异步拟合入口（同步执行路径不调用） */
  fitAsync?: AsynchronousRegressionFit<never>;
}>;

/**
 * 从回归方法 Schema 中提取唯一注册键 `kind`
 * @param schema 回归方法的对象 Schema，其 `kind` 字段须为非空字符串字面量
 * @returns 提取出的 `kind` 字面量字符串
 * @throws {RetikzDataError} Schema 不是对象或 `kind` 不是非空字面量时抛出
 */
export const extractRegressionKind = (schema: ZodType): string => {
  if (!(schema instanceof ZodObject))
    throw new RetikzDataError('data: regression schema must be an object with a literal kind');

  const kind = schema.shape.kind;
  if (!(kind instanceof ZodLiteral) || typeof kind.value !== 'string' || kind.value.trim().length === 0)
    throw new RetikzDataError('data: regression kind must be a non-blank literal');

  return kind.value;
};

/** 经精确解析与实现绑定后的单次回归拟合句柄 */
export type RegressionResolution = Readonly<{
  /** 拟合单组观测数据，返回包装异常与非有限值检查后的模型 */
  fit: (pairs: ReadonlyArray<RegressionPair>, options?: RegressionFitOptions) => RegressionModel;
  /** 校验预测区间是否合法 */
  validateExtent: (extent: readonly [number, number]) => void;
}>;
