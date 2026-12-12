import type { ZodType } from 'zod';
import { ZodLiteral, ZodObject } from 'zod';

import { RetikzPlotError } from '../../error';
import type { CellProjectableCoordinate, CoordinateFrame } from './types';

/**
 * 判断坐标帧是否支持 cell 类几何投影
 * @description interval、reference band 等 mark 先构造逻辑 Cell，再要求 frame.projectCell 把 Cell 投成 rect / sector / contour。
 *   这个 guard 只表示“能投 cell”，不表示 mark 侧一定能构造 cell；自定义 interval 仍需要 roleScales
 * @param coordinate 待检查的运行时坐标帧
 * @returns 是否提供可调用的 projectCell 能力
 */
export const hasProjectCell = (coordinate: CoordinateFrame): coordinate is CellProjectableCoordinate => {
  const candidate = coordinate as { projectCell?: unknown };
  return typeof candidate.projectCell === 'function';
};

/**
 * 从坐标系定义的 `schema.shape.type` 字面量提取注册表键
 * @description 传入的 `schema` 必须为包含非空字符串字面量 `type` 的 `ZodObject`
 * @param schema 坐标系定义的 Zod schema
 * @returns 提取到的坐标系类型标识字符串
 * @throws {RetikzPlotError} 当 `schema` 不是对象 schema 或 `type` 不是非空字符串字面量时抛出
 */
export const extractCoordinateType = (schema: ZodType): string => {
  if (!(schema instanceof ZodObject)) {
    throw new RetikzPlotError('plot: coordinate registration schema must be a ZodObject with a literal type field');
  }

  const typeSchema = schema.shape.type;
  if (!(typeSchema instanceof ZodLiteral) || typeof typeSchema.value !== 'string' || typeSchema.value.length === 0) {
    throw new RetikzPlotError('plot: coordinate registration schema must declare type as a non-empty z.literal string');
  }

  return typeSchema.value;
};
