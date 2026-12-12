import type { CoordinateFrame, PolarCoordinateFrame } from '../../../contract';
import { BuiltinPlotCoordinate } from '../../../schemas';
import type { CartesianCoordinateFrame } from '../features';

/**
 * 判断运行时坐标帧是否为内置二维笛卡尔帧
 * @description 仅匹配内置 `cartesian2D` 类型，自定义坐标帧即使声明了 `x`、`y` 角色也不命中
 * @param coordinate 待检测的运行时坐标帧
 * @returns 为内置二维笛卡尔帧时返回 `true`
 */
export const isCartesianCoordinateFrame = (coordinate: CoordinateFrame): coordinate is CartesianCoordinateFrame =>
  coordinate.type === BuiltinPlotCoordinate.Cartesian2D;

/**
 * 判断运行时坐标帧是否为内置二维极坐标帧
 * @param coordinate 待检测的运行时坐标帧
 * @returns 为内置二维极坐标帧时返回 `true`
 */
export const isPolarCoordinateFrame = (coordinate: CoordinateFrame): coordinate is PolarCoordinateFrame =>
  coordinate.type === BuiltinPlotCoordinate.Polar2D;

/**
 * 判断运行时坐标帧是否为非内置自定义坐标系创建的通用坐标帧
 * @param coordinate 待检测的运行时坐标帧
 * @returns 当 `coordinate.type` 不属于任一内置坐标系类型时返回 `true`
 */
export const isGenericCoordinateFrame = (coordinate: CoordinateFrame): boolean =>
  coordinate.type !== BuiltinPlotCoordinate.Cartesian2D &&
  coordinate.type !== BuiltinPlotCoordinate.Polar2D &&
  coordinate.type !== BuiltinPlotCoordinate.Cartesian1D &&
  coordinate.type !== BuiltinPlotCoordinate.Polar1D;
