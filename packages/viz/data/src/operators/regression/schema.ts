import { createOpenStringSchema, JsonValueSchema } from '@retikz/foundation';
import type { input } from 'zod';
import { array, literal, looseObject, number, strictObject, string, union } from 'zod';

/** 内置回归拟合方法标识；实际可用方法由当前注册表决定 */
export const BuiltinRegressionMethod = {
  /** 从候选方法中按同组观测择优 */
  Auto: 'auto',
  /** 线性拟合 */
  Linear: 'linear',
  /** 二次多项式拟合 */
  Quadratic: 'quadratic',
  /** 指定阶数的多项式拟合 */
  Polynomial: 'polynomial',
  /** 对数拟合 */
  Logarithmic: 'logarithmic',
  /** 指数拟合 */
  Exponential: 'exponential',
  /** 幂函数拟合 */
  Power: 'power',
} as const;

/** 校验可序列化的回归方法声明，具体参数由命中的方法定义进一步校验 */
export const RegressionMethodSchema = looseObject({
  kind: createOpenStringSchema(BuiltinRegressionMethod).describe('Registered regression method kind'),
})
  .catchall(JsonValueSchema)
  .describe('Regression method with JSON parameters');

/** 内置回归方法的精确参数 Schema 集合 */
export const BUILTIN_REGRESSION_METHOD_SCHEMAS = {
  Auto: strictObject({
    kind: literal(BuiltinRegressionMethod.Auto),
    candidates: array(
      union([
        string()
          .trim()
          .min(1)
          .transform(kind => ({ kind })),
        RegressionMethodSchema,
      ]),
    )
      .min(1)
      .default(() => ['linear', 'quadratic', 'logarithmic', 'exponential', 'power'].map(kind => ({ kind })))
      .describe('Ordered regression candidates; defaults exclude polynomial and custom methods'),
  }),
  Linear: strictObject({ kind: literal(BuiltinRegressionMethod.Linear) }),
  Quadratic: strictObject({ kind: literal(BuiltinRegressionMethod.Quadratic) }),
  Polynomial: strictObject({
    kind: literal(BuiltinRegressionMethod.Polynomial),
    order: number().int().min(2).max(6).default(3).describe('Polynomial degree'),
  }),
  Logarithmic: strictObject({ kind: literal(BuiltinRegressionMethod.Logarithmic) }),
  Exponential: strictObject({ kind: literal(BuiltinRegressionMethod.Exponential) }),
  Power: strictObject({ kind: literal(BuiltinRegressionMethod.Power) }),
};

/** 可序列化的回归拟合方法声明 IR */
export type IRRegressionMethod = input<typeof RegressionMethodSchema>;
