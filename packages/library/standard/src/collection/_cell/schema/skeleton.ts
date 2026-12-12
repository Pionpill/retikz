import { NonNegativeIntegerSchema } from '@retikz/foundation';
import { array, never, strictObject, string, union } from 'zod';

/**
 * 校验一维集合的骨架槽位配置，用于在无真实数据时按占位数量或文本标签生成单元格
 * @description 两种分支互斥：传入 `{ count }` 生成指定数量的空格；传入 `{ labels }` 按数组顺序生成对应文本格，空字符串表示空格且数组长度决定单元格总数
 */
export const LinearCellSkeletonSchema = union([
  strictObject({
    count: NonNegativeIntegerSchema.describe('Number of contentless cells.'),
    labels: never().optional().describe('Not accepted in this input branch.'),
  }),
  strictObject({
    labels: array(string()).describe(
      'Inside-cell plain text in order; empty text means absent content. Length determines cell count.',
    ),
    count: never().optional().describe('Not accepted in this input branch.'),
  }),
]).describe('Schematic cells from either a count or symbolic labels, without real data.');
