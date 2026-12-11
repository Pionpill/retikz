import { AxisLineTargetSchema } from '@retikz/core';
import type { IRPlotPathMark, IRPlotPathStep } from '@retikz/plot';
import { DrawWay, parseTargetSugar, parseWayWithTargets } from '@retikz/vanilla';
import { normalizePathArrow } from '@retikz/vanilla';

import { RetikzPlotVanillaError } from '../../error';
import type { InputPlotPathMark } from './input-marks';

/**
 * 将路径图元的编写简写（`way`、`children`、`arrow`）归一化为可持久化的路径步骤与属性
 * @param input 路径图元编写输入
 * @returns 不含 `type` 字段的规范 `IRPlotPathMark` 结构
 * @throws {RetikzPlotVanillaError} 几何来源不唯一、显式步骤与曲线配置冲突、带状路径使用箭头简写或解析失败时抛出
 */
export const normalizePlotPathMark = (input: InputPlotPathMark): Omit<IRPlotPathMark, 'type'> => {
  const { way, children, arrow, encodings, properties, resolveLabel: _resolveLabel, ...rest } = input;
  if (properties?.kind === 'ribbon' && arrow !== undefined)
    throw new RetikzPlotVanillaError('Ribbon paths cannot use arrow shorthand');
  const hasSourceGeometry =
    encodings !== undefined && ['steps', 'position', 'from', 'to'].some(key => key in encodings);
  if (Number(way !== undefined) + Number(children !== undefined) + Number(hasSourceGeometry) !== 1)
    throw new RetikzPlotVanillaError('Path requires exactly one of way, children, steps, position, or from/to');
  if (way !== undefined || children !== undefined || encodings.steps !== undefined) {
    for (const field of ['curve', 'closure', 'closed', 'connectNulls', 'interpolation', 'connection'] as const) {
      if (properties?.[field] !== undefined) throw new RetikzPlotVanillaError(`Explicit steps cannot use ${field}`);
    }
  }
  let steps: Array<IRPlotPathStep> | undefined = children;
  try {
    if (way !== undefined)
      steps = parseWayWithTargets(way, {
        target: value => {
          if (typeof value === 'string') return parseTargetSugar(value);
          if ('type' in value && 'position' in value)
            return value.type === DrawWay.Accumulate
              ? { relativeAccumulate: value.position }
              : { relative: value.position };
          return value;
        },
        control: value => value,
        axisTarget: value => {
          if (typeof value !== 'string') return value;
          return AxisLineTargetSchema.parse(parseTargetSugar(value));
        },
      }).map(({ type: _type, ...step }) => step);
    const normalizedArrow = normalizePathArrow(arrow);
    return {
      ...rest,
      encodings: (steps === undefined ? encodings : { ...encodings, steps }) as IRPlotPathMark['encodings'],
      ...(properties === undefined && normalizedArrow === undefined
        ? {}
        : { properties: { ...properties, ...(normalizedArrow === undefined ? {} : { arrow: normalizedArrow }) } }),
    };
  } catch (cause) {
    throw new RetikzPlotVanillaError('Unable to normalize Plot path construction', { cause });
  }
};
