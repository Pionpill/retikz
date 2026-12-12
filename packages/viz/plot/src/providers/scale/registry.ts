import * as data from '@retikz/data';

import { RetikzPlotError } from '../../error';

/** Plot 消费的内置数据比例尺数学定义集合 */
export const BUILTIN_PLOT_SCALES = data.BUILTIN_SCALES;

/**
 * 合并内置与自定义比例尺数学定义并构建按类型索引的注册表
 * @param custom 自定义比例尺定义列表，默认为空数组
 * @returns 按比例尺类型名称索引的注册表
 * @throws {RetikzPlotError} 当自定义比例尺定义存在冲突或非法配置时抛出
 */
export const resolveScaleRegistry = (
  custom: ReadonlyArray<data.ScaleDefinition> = [],
): Map<string, data.ScaleDefinition> => {
  try {
    return new Map(data.resolveScaleRegistry(custom));
  } catch (cause) {
    throw new RetikzPlotError('plot: invalid scale registry', { cause });
  }
};
