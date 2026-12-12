import type { JsonValue } from '@retikz/foundation';
import type { output } from 'zod';

import type { IRCell } from '../schema';
import { DataExpandComponent } from './schema';
import type { DataExpandSchema } from './schema';

/**
 * 将单个 JSON 值转换为集合单元格定义
 * @description 非空数组与非空对象在 `dataExpand` 允许时分别递归展开为嵌套的 `array` 或 `map` 组件；
 * 空数组、空对象、未启用展开的复合值及基础值则序列化为 JSON 文本作为单元格内容
 * @param value 待转换的 JSON 值
 * @param dataExpand 嵌套数组与对象的展开策略
 * @param inheritContentWidth 为 `true` 时，向自动展开的嵌套数组传递按内容计算宽度的默认布局；默认为 `false`
 * @returns 生成的稀疏单元格定义
 */
export const createDataCell = (
  value: JsonValue,
  dataExpand: output<typeof DataExpandSchema>,
  inheritContentWidth = false,
): IRCell => {
  // 窄化 JSON 联合类型中的只读数组分支
  const isJsonArray = (jsonValue: JsonValue): jsonValue is ReadonlyArray<JsonValue> => Array.isArray(jsonValue);

  const expandArray = dataExpand === true || (dataExpand !== false && dataExpand.includes(DataExpandComponent.Array));
  const expandMap = dataExpand === true || (dataExpand !== false && dataExpand.includes(DataExpandComponent.Map));
  if (isJsonArray(value))
    return {
      content:
        value.length === 0 || !expandArray
          ? JSON.stringify(value)
          : {
              namespace: 'standard',
              type: 'array',
              data: value,
              dataExpand,
              ...(inheritContentWidth ? { defaultCell: { layout: { width: 'content' as const } } } : {}),
            },
    };

  if (value !== null && typeof value === 'object')
    return {
      content:
        Object.keys(value).length === 0 || !expandMap
          ? JSON.stringify(value)
          : inheritContentWidth
            ? {
                namespace: 'standard',
                type: 'map',
                entries: Object.entries(value).map(([key, childValue]) => ({
                  key,
                  value: createDataCell(childValue, dataExpand, true),
                })),
              }
            : { namespace: 'standard', type: 'map', data: value, dataExpand },
    };

  return { content: JSON.stringify(value) };
};
