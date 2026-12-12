import type { ScaleDefinition } from '@retikz/data';
import { coerceTimestamp, FieldMeasurementType } from '@retikz/data';
import { isFiniteNumber } from '@retikz/math';

import type {
  ChannelScaleResolution,
  ChannelScaleResolveContext,
  PositionScale,
  PositionScaleContinuity,
  PositionScalePolicy,
} from '../../contract';
import { isBuiltinScaleOperation } from '../../contract';
import { RetikzPlotError } from '../../error';
import { safeExtent, POSITION_SCALE_POLICIES } from '../../providers';
import type { IRPlotMark, IRPlotScale, IRPlotScaleOperation } from '../../schemas';
import { PathClosureKind, BuiltinPlotMark, BuiltinPlotScale } from '../../schemas';
import { resolvePaddedDomain } from './domain';
import { positionScaleOf, resolvePositionMapping, domainPaddingScaleOf, resolveColorMapping } from './mapping';
import type { ScaleResolveContext } from './types';

/**
 * 读取指定比例尺类型在位置通道上的消费策略（合并内置策略与自定义位置通道声明）
 * @param type 比例尺类型名称
 * @param context 包含比例尺注册表、自定义通道与当前角色的解析上下文
 * @returns 命中的位置比例尺消费策略；非位置比例尺返回 `undefined`
 * @throws {RetikzPlotError} 当多个位置通道为同一比例尺类型声明了冲突策略时抛出
 */
export const resolvePositionScalePolicy = (
  type: string,
  context: ScaleResolveContext,
): PositionScalePolicy | undefined => {
  let policy = POSITION_SCALE_POLICIES[type];
  for (const channel of context.channels ?? []) {
    if (channel.kind !== 'position' || (context.role !== undefined && channel.role !== context.role)) continue;
    const candidate = channel.scales?.[type];
    if (candidate === undefined) continue;
    if (
      policy !== undefined &&
      (policy.continuity !== candidate.continuity ||
        policy.allowsBaseline !== candidate.allowsBaseline ||
        policy.tickKind !== candidate.tickKind ||
        policy.padding !== candidate.padding)
    )
      throw new RetikzPlotError(`conflicting position channel policies for scale type "${type}"`);
    policy = candidate;
  }
  return policy;
};

/**
 * 查找并校验 scale definition
 * @description 只负责 registry lookup；custom operation 的 schema 校验在实际调用 definition 前完成
 */
export const resolveScaleDefinition = (
  operation: IRPlotScaleOperation,
  context: ScaleResolveContext,
): ScaleDefinition => {
  const def = context.registry.get(operation.type);
  if (def === undefined) {
    throw new RetikzPlotError(
      `plot: scale type "${operation.type}" is not registered; pass a ScaleDefinition via options.definitions.scales`,
    );
  }

  return def;
};

/**
 * 为内置 position scale 计算最终 domain
 * @description 默认值域、单值展开和 domain padding 都在 resolve 层完成；provider definition 只接收已确定的 operation 并构建运行时 scale。自定义 definition 保留原始 operation 与既有 contract
 */
export const resolveBuiltinPositionOperation = (
  operation: IRPlotScaleOperation,
  values: Array<unknown>,
  fallbackRange: readonly [number, number],
): IRPlotScaleOperation => {
  if (!isBuiltinScaleOperation(operation)) return operation;

  const numericValues = values.filter(isFiniteNumber);

  switch (operation.type) {
    case BuiltinPlotScale.Linear:
      return {
        ...operation,
        domain: resolvePaddedDomain({
          scaleName: operation.name,
          family: 'linear',
          domain: operation.domain ?? safeExtent(numericValues),
          range: operation.range ?? fallbackRange,
          domainPadding: operation.domainPadding,
          singleValueSpan: operation.singleValueSpan,
        }),
      };
    case BuiltinPlotScale.Log: {
      const positiveValues = numericValues.filter(value => value > 0);
      const [lo, hi] = positiveValues.length === 0 ? [1, 10] : safeExtent(positiveValues);

      return {
        ...operation,
        domain: resolvePaddedDomain({
          scaleName: operation.name,
          family: 'log',
          domain: operation.domain ?? [lo, hi],
          range: operation.range ?? fallbackRange,
          domainPadding: operation.domainPadding,
          singleValueSpan: operation.singleValueSpan,
          base: operation.base,
        }),
      };
    }
    case BuiltinPlotScale.Pow: {
      const sourceDomain = operation.domain ?? safeExtent(numericValues);
      const exponent = operation.exponent ?? 2;
      if (!Number.isInteger(exponent) && (sourceDomain[0] < 0 || sourceDomain[1] < 0)) {
        throw new RetikzPlotError(
          `plot: pow scale "${operation.name}" with non-integer exponent ${exponent} requires a non-negative domain (got [${sourceDomain[0]}, ${sourceDomain[1]}])`,
        );
      }

      return {
        ...operation,
        domain: resolvePaddedDomain({
          scaleName: operation.name,
          family: 'pow',
          domain: sourceDomain,
          range: operation.range ?? fallbackRange,
          domainPadding: operation.domainPadding,
          singleValueSpan: operation.singleValueSpan,
          exponent,
        }),
      };
    }
    case BuiltinPlotScale.Sqrt:
      return {
        ...operation,
        domain: resolvePaddedDomain({
          scaleName: operation.name,
          family: 'sqrt',
          domain: operation.domain ?? safeExtent(numericValues.filter(value => value >= 0)),
          range: operation.range ?? fallbackRange,
          domainPadding: operation.domainPadding,
          singleValueSpan: operation.singleValueSpan,
        }),
      };
    case BuiltinPlotScale.Symlog:
      return {
        ...operation,
        domain: resolvePaddedDomain({
          scaleName: operation.name,
          family: 'symlog',
          domain: operation.domain ?? safeExtent(numericValues),
          range: operation.range ?? fallbackRange,
          domainPadding: operation.domainPadding,
          singleValueSpan: operation.singleValueSpan,
          constant: operation.constant,
        }),
      };
    case BuiltinPlotScale.Radial:
      return {
        ...operation,
        domain: resolvePaddedDomain({
          scaleName: operation.name,
          family: 'radial',
          domain: operation.domain ?? safeExtent(numericValues.filter(value => value >= 0)),
          range: operation.range ?? fallbackRange,
          domainPadding: operation.domainPadding,
          singleValueSpan: operation.singleValueSpan,
        }),
      };
    case BuiltinPlotScale.Time: {
      const stamps = values.map(coerceTimestamp).filter((stamp): stamp is number => stamp !== null);
      return {
        ...operation,
        domain: resolvePaddedDomain({
          scaleName: operation.name,
          family: 'time',
          domain: operation.domain ?? safeExtent(stamps),
          range: fallbackRange,
          domainPadding: operation.domainPadding,
          singleValueSpan: operation.singleValueSpan,
        }),
      };
    }
    default:
      return operation;
  }
};

/**
 * 根据 position scale operation 建立位置 scale
 * @description 统一处理 definition lookup、custom operation schema boundary 与 position/channel family 诊断
 */
export const resolvePositionScale = (
  operation: IRPlotScaleOperation,
  values: Array<unknown>,
  fallbackRange: readonly [number, number],
  context: ScaleResolveContext,
): PositionScale => {
  resolveScaleDefinition(operation, context);
  const policy = resolvePositionScalePolicy(operation.type, context);
  if (policy === undefined) {
    throw new RetikzPlotError(
      `resolvePositionScale: ${operation.type} scale "${operation.name}" cannot drive a positional (x/y) channel; color scales bind the color channel only`,
    );
  }

  const effectiveOperation = resolveBuiltinPositionOperation(operation, values, fallbackRange);

  const mapping = resolvePositionMapping(effectiveOperation, values, fallbackRange, context);
  if (
    isBuiltinScaleOperation(operation) &&
    (operation.type === 'band' || operation.type === 'point') &&
    operation.domainPadding !== undefined
  ) {
    const padding = operation.domainPadding;
    if (typeof padding === 'object' && padding.kind === 'mark')
      throw new RetikzPlotError('mark domainPadding requires a coordinate padding context');
    const lower = typeof padding === 'number' ? padding : (padding.lower ?? 0);
    const upper = typeof padding === 'number' ? padding : (padding.upper ?? 0);
    const divisor =
      typeof padding === 'object' && padding.kind === 'ratio'
        ? 1 + lower + upper
        : Math.abs(fallbackRange[1] - fallbackRange[0]);
    if (divisor <= 0 || lower + upper >= divisor)
      throw new RetikzPlotError('categorical domainPadding leaves no positive range');
    return domainPaddingScaleOf(mapping, operation.name, policy).createScale(
      { lower: lower / divisor, upper: upper / divisor },
      fallbackRange,
    );
  }
  return positionScaleOf(mapping, operation.type, policy);
};

/**
 * 读取位置比例尺对应的拓扑连续性（`continuous` 或 `discrete`），供坐标系推断插值与边界默认值
 * @param operation 比例尺操作配置
 * @param context 比例尺解析上下文
 * @returns 该位置比例尺的拓扑连续性
 * @throws {RetikzPlotError} 当比例尺类型未注册或不属于位置比例尺时抛出
 */
export const resolvePositionScaleContinuity = (
  operation: IRPlotScaleOperation,
  context: ScaleResolveContext,
): PositionScaleContinuity => {
  resolveScaleDefinition(operation, context);
  const policy = resolvePositionScalePolicy(operation.type, context);
  if (policy === undefined) {
    throw new RetikzPlotError(
      `resolvePositionScaleContinuity: ${operation.type} scale "${operation.name}" cannot drive a positional (x/y) channel; color scales do not declare position continuity`,
    );
  }

  return policy.continuity;
};

/**
 * 根据 channel scale operation 建立颜色通道解析结果
 * @description position scale 绑定 color 通道与字段类型不兼容都会 fail-loud；legend 只解析外观时可关闭字段兼容诊断
 */
export const resolveChannelScale = (
  operation: IRPlotScaleOperation,
  values: Array<unknown>,
  context: ChannelScaleResolveContext,
  scaleContext: ScaleResolveContext,
  options: { checkFieldCompatible?: boolean } = {},
): ChannelScaleResolution => {
  const def = resolveScaleDefinition(operation, scaleContext);
  if (POSITION_SCALE_POLICIES[operation.type] !== undefined) {
    throw new RetikzPlotError(
      `plot: scale "${operation.name}" of type "${operation.type}" is not a color scale (color channels bind ordinal / sequential / diverging / quantize / threshold / quantile)`,
    );
  }

  if (options.checkFieldCompatible !== false && !def.isFieldCompatible(context.fieldType)) {
    throw new RetikzPlotError(
      `plot: color scale "${operation.name}" (${operation.type}) is incompatible with a ${context.fieldType ?? 'untyped'} field`,
    );
  }

  return resolveColorMapping(operation, values, context, scaleContext);
};

/**
 * 校验 position scale 与字段类型是否兼容
 * @description 只对 position family 生效，未知 type 与 channel family 交由对应 scale resolver 报错
 */
export const assertScaleFieldCompatible = (
  role: string,
  scaleType: string,
  fieldType: FieldMeasurementType,
  scaleName: string,
  context: ScaleResolveContext,
): void => {
  const def = context.registry.get(scaleType);
  if (def === undefined || resolvePositionScalePolicy(scaleType, context) === undefined) return;
  if (!def.isFieldCompatible(fieldType)) {
    throw new RetikzPlotError(
      `plot: coordinate.${role} scale "${scaleName}" (${scaleType}) is incompatible with ${fieldType} field`,
    );
  }
};

/**
 * 校验值轴 scale 是否允许 baseline mark
 * @description interval、baseline area 与 stack closure 需要值域包含 0；不允许的非线性 scale fail-loud
 */
export const assertBaselineScaleCompatible = (
  valueScaleType: string,
  marks: ReadonlyArray<IRPlotMark>,
  context: ScaleResolveContext,
): void => {
  const def = context.registry.get(valueScaleType);
  if (def === undefined || resolvePositionScalePolicy(valueScaleType, context)?.allowsBaseline !== false) return;

  const hasBaselineMark = marks.some(
    mark =>
      mark.type === BuiltinPlotMark.Interval ||
      (mark.type === BuiltinPlotMark.Path &&
        (mark.properties?.closure?.kind === PathClosureKind.Baseline ||
          mark.properties?.closure?.kind === PathClosureKind.Stack)),
  );
  if (hasBaselineMark) {
    throw new RetikzPlotError(
      `nonlinear continuous scale (${valueScaleType}) cannot be used with interval/area/path closure because their baseline participates in the value axis; use a linear value scale or an open point/line mark`,
    );
  }
};

/**
 * 按字段测量类型派生默认位置比例尺配置
 * @description `temporal` 派生为 `time`，`categorical` 派生为 `band`，其余类型或未定类型派生为 `linear`
 */
export const derivePositionScale = (fieldType: FieldMeasurementType | undefined, name: string): IRPlotScale => {
  switch (fieldType) {
    case FieldMeasurementType.Temporal:
      return { type: BuiltinPlotScale.Time, name };
    case FieldMeasurementType.Categorical:
      return { type: BuiltinPlotScale.Band, name };
    default:
      return { type: BuiltinPlotScale.Linear, name };
  }
};
