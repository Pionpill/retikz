import { createDataCell, DataExpandSchema } from '../../_cell/data';
import { resolveCell } from '../../_cell/resolve';
import type { IRMap } from '../schema';
import { MapLayoutSchema } from '../schema';
import type { CanonicalMap } from './types';

/**
 * 将键值映射源声明规范化为完整的编译输入模型
 * @description 会统一展开 `entries`、`data` 或 `skeleton` 三种互斥内容来源，按整体默认、键或值角色默认、单元格自身的优先级合并样式与布局，并将间距配置统一归一化为 `{ row, column }` 形式
 * @param source 原始键值映射声明
 * @returns 已完成内容展开、角色样式继承与行列间距归一化的规范化映射模型
 */
export const resolveMap = (source: IRMap): CanonicalMap => {
  const { data, entries, skeleton, dataExpand, ...input } = source;
  const { defaultCell, layout: sourceLayout } = input;
  const expansion = dataExpand ?? DataExpandSchema.parse(undefined);
  const cells =
    skeleton !== undefined
      ? skeleton.keys.map(key => ({ key, value: {} }))
      : data === undefined
        ? entries
        : Object.entries(data).map(([key, value]) => ({
            key,
            value: createDataCell(value, expansion),
          }));
  const { style, layout, key, value } = defaultCell ?? {};
  const gap = sourceLayout?.gap ?? MapLayoutSchema.shape.gap.parse(undefined);

  return {
    ...input,
    entries: cells.map((entry, index) => ({
      key: resolveCell(entry.key, {
        contentPath: entries === undefined ? undefined : ['entries', index, 'key', 'content'],
        overallStyle: style,
        overallLayout: layout,
        roleStyle: key?.style,
        roleLayout: key?.layout,
        isKey: true,
      }),
      value: resolveCell(entry.value, {
        contentPath: entries === undefined ? undefined : ['entries', index, 'value', 'content'],
        overallStyle: style,
        overallLayout: layout,
        roleStyle: value?.style,
        roleLayout: value?.layout,
      }),
    })),
    layout: { ...sourceLayout, gap: typeof gap === 'number' ? { row: gap, column: gap } : gap },
  };
};
