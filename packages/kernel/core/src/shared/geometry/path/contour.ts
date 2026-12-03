import type { ContourCommand, ContourSegment, FilletSolution, Position } from '@retikz/math';
import { buildContourCommands, intersectContourRay, solveContourFillets } from '@retikz/math';

import { RetikzCoreError, RetikzCoreErrorCode } from '../../../error';

/**
 * 计算轮廓各接缝的圆角解
 * @param segments 轮廓段序列
 * @param cornerRadius 期望圆角半径；省略或不大于 0 时返回空数组
 * @param closed 是否为闭合轮廓，默认 `true`
 * @returns 与各接缝对应的圆角解数组
 * @throws 遇到需要倒角的圆弧-圆弧接缝时抛出 `RetikzCoreError`
 */
export const filletContour = (
  segments: Array<ContourSegment>,
  cornerRadius?: number,
  closed = true,
): Array<FilletSolution> => {
  const fillets = solveContourFillets(segments, cornerRadius, closed);
  if (fillets === undefined) {
    throw new RetikzCoreError(RetikzCoreErrorCode.Geometry, 'filletContour: arc-arc seam fillet is not supported');
  }
  return fillets;
};

/**
 * 将轮廓段转换为带圆角的路径命令序列，可复用已算好的圆角解
 * @param segments 轮廓段序列
 * @param cornerRadius 期望圆角半径；传入 `fillets` 时忽略
 * @param fillets 可选的预计算圆角解列表；省略时即时调用 `filletContour`
 * @param closed 是否为闭合轮廓，默认 `true`
 * @returns 路径命令序列
 * @throws 未提供 `fillets` 且遇到不支持的圆弧-圆弧接缝时抛出 `RetikzCoreError`
 */
export const contourCommands = (
  segments: Array<ContourSegment>,
  cornerRadius?: number,
  fillets?: Array<FilletSolution>,
  closed = true,
): Array<ContourCommand> =>
  buildContourCommands(segments, fillets ?? filletContour(segments, cornerRadius, closed), closed);

/**
 * 计算从指定起点射向目标点的射线与圆角轮廓的最近交点
 * @param segments 轮廓段序列
 * @param cornerRadius 期望圆角半径；传入 `fillets` 时忽略
 * @param rayOrigin 射线起点
 * @param toward 射线指向的目标点
 * @param fillets 可选的预计算圆角解列表；省略时即时调用 `filletContour`
 * @returns 最近正向交点坐标；无命中时返回 `undefined`
 * @throws 未提供 `fillets` 且遇到不支持的圆弧-圆弧接缝时抛出 `RetikzCoreError`
 */
export const boundaryFromContour = (
  segments: Array<ContourSegment>,
  cornerRadius: number | undefined,
  rayOrigin: Position,
  toward: Position,
  fillets: Array<FilletSolution> = filletContour(segments, cornerRadius),
): Position | undefined => intersectContourRay(segments, rayOrigin, toward, fillets);
