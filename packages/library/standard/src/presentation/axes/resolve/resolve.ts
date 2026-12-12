import type { IRAxes } from '..';
import { RetikzStandardError, RetikzStandardErrorCode } from '../../../_shared/errors';
import { getLatticeRangeError } from '../../_shared/lattice';
import { AxesTickSourceKind } from '../constants';
import { AxesSchema } from '../schema';
import { axesTickRangeOf, enumerateAxesTickValues, resolveAxesExtent } from '../ticks';
import type { CanonicalAxes, CanonicalAxesAxis, CanonicalAxesTicks } from './types';

/**
 * 校验依赖默认值展开后才能确定的单轴约束
 * @description 当作者省略网格偏移、规则刻度半轴范围或刻度端点留白时，在补全默认值后重新验证格点枚举上限与刻度标签引用关系
 * @param source 原始单轴输入，用于判断哪些字段由默认值补齐
 * @param axis 补齐默认值后的规范化单轴配置
 * @param key 所属轴标识（`'x'` 或 `'y'`），用于构造错误路径
 * @throws {RetikzStandardError} 格点数量越界或刻度标签未命中实际生成的刻度时抛出 `ResolveInvalid` 错误
 */
const checkDefaultDependentValues = (source: IRAxes['x'], axis: CanonicalAxesAxis, key: string): void => {
  const fail = (message: string, path: Array<string | number>): never => {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.ResolveInvalid,
      message,
      details: { path: [key, ...path] },
    });
  };

  if (axis.grid && source.grid && source.grid.offset === undefined) {
    const error = getLatticeRangeError({
      min: -axis.extent.negative,
      max: axis.extent.positive,
      spacing: axis.grid.spacing,
      origin: axis.grid.offset,
      includeBoundary: false,
    });
    if (error !== undefined) fail(error, ['grid', 'spacing']);
  }

  if (!axis.ticks || !source.ticks) return;

  const ticks = axis.ticks;
  if (
    ticks.source.kind === AxesTickSourceKind.Spacing &&
    source.ticks.source.kind === AxesTickSourceKind.Spacing &&
    source.ticks.source.extent === undefined
  ) {
    const error = getLatticeRangeError({
      ...axesTickRangeOf(axis.extent, ticks.source.extent),
      spacing: ticks.source.spacing,
      origin: 0,
      includeBoundary: false,
    });
    if (error !== undefined) fail(error, ['ticks', 'source', 'spacing']);
  }

  if (ticks.labels) {
    const values = enumerateAxesTickValues(ticks.source, axis.extent, ticks.endpointGap);
    ticks.labels.entries.forEach((entry, index) => {
      if (
        !values.some(
          value =>
            Math.abs(value - entry.value) <= Number.EPSILON * Math.max(1, Math.abs(value), Math.abs(entry.value)) * 8,
        )
      ) {
        fail('Tick label values must refer to an emitted tick.', ['ticks', 'labels', 'entries', index, 'value']);
      }
    });
  }
};

/**
 * 规范化单条坐标轴的配置并补齐各项默认值
 * @description 将对称轴长与文本标签简写展开为完整对象，按 `AxesSchema` 定义填充缺省参数，未显式设置轴标签时默认使用轴标识本身
 * @param source 原始单轴输入配置
 * @param key 当前处理的坐标轴标识（`'x'` 或 `'y'`）
 * @returns 已补齐默认值并通过约束校验的规范化单轴配置
 * @throws {RetikzStandardError} 默认值展开后触发格点超限或刻度标签不匹配时抛出 `ResolveInvalid` 错误
 */
const resolveAxis = (source: IRAxes['x'], key: 'x' | 'y'): CanonicalAxesAxis => {
  const label = source.label ?? key;
  const axisSchema = AxesSchema.shape.x;
  const labelSchema = axisSchema.shape.label.unwrap().options[2];
  const tickSchema = axisSchema.shape.ticks.unwrap().options[1].shape;
  const rawTicks = source.ticks;
  const ticks: CanonicalAxesTicks | false | undefined = rawTicks && {
    ...rawTicks,
    side: rawTicks.side ?? tickSchema.side.parse(undefined),
    length: rawTicks.length ?? tickSchema.length.parse(undefined),
    endpointGap: rawTicks.endpointGap ?? tickSchema.endpointGap.parse(undefined),
    source:
      rawTicks.source.kind === AxesTickSourceKind.Spacing
        ? {
            ...rawTicks.source,
            extent: rawTicks.source.extent ?? tickSchema.source.options[0].shape.extent.parse(undefined),
          }
        : rawTicks.source,
    labels: rawTicks.labels && {
      ...rawTicks.labels,
      offset: rawTicks.labels.offset ?? tickSchema.labels.unwrap().options[1].shape.offset.parse(undefined),
    },
  };
  const canonical: CanonicalAxesAxis = {
    ...source,
    extent: resolveAxesExtent(source.extent),
    line:
      source.line === false
        ? false
        : {
            ...source.line,
            arrows: source.line?.arrows ?? axisSchema.shape.line.unwrap().options[1].shape.arrows.parse(undefined),
          },
    label:
      label === false
        ? false
        : typeof label === 'object' && !Array.isArray(label) && 'text' in label
          ? {
              ...label,
              end: label.end ?? labelSchema.shape.end.parse(undefined),
              offset: label.offset ?? labelSchema.shape.offset.parse(undefined),
            }
          : {
              text: label,
              end: labelSchema.shape.end.parse(undefined),
              offset: labelSchema.shape.offset.parse(undefined),
            },
    grid: source.grid && {
      ...source.grid,
      offset: source.grid.offset ?? axisSchema.shape.grid.unwrap().options[1].shape.offset.parse(undefined),
    },
    ticks,
  };
  checkDefaultDependentValues(source, canonical, key);

  return canonical;
};

/**
 * 将坐标轴原始输入规范化为供下沉编译使用的完整配置
 * @description 补齐原点位置、原点标签以及横纵双轴的默认配置，同时校验依赖默认值才能判定的刻度与网格约束
 * @param source 持久化的坐标轴复合图元输入
 * @returns 全部默认值与简写均已展开的规范化坐标轴配置
 * @throws {RetikzStandardError} 展开默认值后发现格点范围超限或刻度标签引用无效时抛出 `ResolveInvalid` 错误
 */
export const resolveAxes = (source: IRAxes): CanonicalAxes => {
  const originSchema = AxesSchema.shape.origin.unwrap().shape;
  const origin = {
    ...source.origin,
    position: source.origin?.position ?? originSchema.position.parse(undefined),
    label: source.origin?.label ?? originSchema.label.parse(undefined),
  };
  const label = origin.label;
  const labelSchema = AxesSchema.shape.origin.unwrap().shape.label.unwrap().options[2];

  return {
    ...source,
    x: resolveAxis(source.x, 'x'),
    y: resolveAxis(source.y, 'y'),
    origin: {
      ...origin,
      label:
        label === false
          ? false
          : typeof label === 'object' && !Array.isArray(label) && 'text' in label
            ? { ...label, offset: label.offset ?? labelSchema.shape.offset.parse(undefined) }
            : { text: label, offset: labelSchema.shape.offset.parse(undefined) },
    },
  };
};
