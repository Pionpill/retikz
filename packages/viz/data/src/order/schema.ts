import type { ValueOf } from '@retikz/foundation';
import { NonBlankStringSchema } from '@retikz/foundation';
import type { infer as ZodInfer } from 'zod';
import { strictObject, enum as zodEnum } from 'zod';

/** 数据排序方向 */
export const DataSortOrder = {
  /** 按字段值升序排列 */
  Ascending: 'ascending',
  /** 按字段值降序排列 */
  Descending: 'descending',
} as const;

/** 数据排序方向取值 */
export type DataSortOrder = ValueOf<typeof DataSortOrder>;

/** 校验单条行排序规则（字段名与可选排序方向） */
export const OrderBySchema = strictObject({
  field: NonBlankStringSchema.describe('Order field'),
  order: zodEnum(DataSortOrder).optional().describe('Sort direction; default ascending'),
}).describe('Row ordering rule');

/** 单条行排序规则，用于 `select` 等操作在选取代表行前稳定排序 */
export type IRDataOrderBy = ZodInfer<typeof OrderBySchema>;
