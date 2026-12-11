import { RetikzTableError } from '../../error';
import { computeTableSpanContributions } from './span-computation';
import { assertTableTrackSize } from './track-validation';

/**
 * 校验轨道间距与静态轨道约束后，将跨轨道单元格尺寸要求传播到逐轨道贡献
 *
 * @param input 规范轨道尺寸、单轨道贡献、跨轨道约束与轨道间距
 * @returns 已冻结的逐轨道尺寸贡献与未满足尺寸列表
 * @throws {RetikzTableError} 当间距、轨道约束或跨度范围非法时抛出
 */
export const propagateTableSpanContributions = (
  input: Parameters<typeof computeTableSpanContributions>[0],
): ReturnType<typeof computeTableSpanContributions> => {
  if (!Number.isFinite(input.gap) || input.gap < 0) {
    throw new RetikzTableError('table: gap must be a finite nonnegative number');
  }
  input.tracks.forEach(assertTableTrackSize);
  return computeTableSpanContributions(input);
};
