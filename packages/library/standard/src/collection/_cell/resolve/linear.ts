import type { JsonValue } from '@retikz/foundation';
import type { input } from 'zod';

import { createDataCell, DataExpandSchema } from '../data';
import type { IRCell, LinearCellSkeletonSchema } from '../schema';

/**
 * 将一维集合的数据源或骨架配置展开为单元格列表
 * @description 传入 `data` 时，按 `dataExpand` 逐项将 JSON 值转换为单元格（未提供 `dataExpand` 时采用 `DataExpandSchema` 的默认策略 `true`）。
 * 传入 `skeleton` 时，若提供 `labels` 则按顺序生成文本格（空字符串视为空格），否则按 `count` 生成对应数量的空格
 * @param source 一维集合的数据输入或骨架占位输入（两者互斥）
 * @param inheritContentWidth 展开 `data` 时是否向自动生成的嵌套数组传递按内容定宽策略；默认为 `false`
 * @returns 按顺序展开得到的稀疏单元格数组
 */
export const expandLinearCells = (
  source:
    | { data: ReadonlyArray<JsonValue>; dataExpand?: input<typeof DataExpandSchema>; skeleton?: never }
    | { data?: never; dataExpand?: never; skeleton: input<typeof LinearCellSkeletonSchema> },
  inheritContentWidth = false,
): Array<IRCell> => {
  if (source.data !== undefined) {
    const expansion = source.dataExpand ?? DataExpandSchema.parse(undefined);
    return source.data.map(value => createDataCell(value, expansion, inheritContentWidth));
  }

  const { skeleton } = source;
  return skeleton.labels !== undefined
    ? skeleton.labels.map(content => (content === '' ? {} : { content }))
    : Array.from({ length: skeleton.count }, () => ({}));
};
