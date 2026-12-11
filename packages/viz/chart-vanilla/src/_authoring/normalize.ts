import { CHART_NAMESPACE } from '@retikz/chart';

import type { InputChartCoordinate, InputChartPresentation } from '../_normalize/chart';
import { normalizeChartCoordinate, normalizeChartPresentation } from '../_normalize/chart';

type ChartPartitionEncodings = Readonly<{
  row?: unknown;
  column?: unknown;
}>;

/**
 * 将 `row` / `column` 字符串字段简写展开为 `{ field }` 分面维度对象
 * @template TEncodings 当前图表的精确字段映射结构类型
 * @param encodings 原始字段映射配置
 * @returns 展开分面字段简写后的字段映射对象
 */
export const normalizeChartPartitionEncodings = <TEncodings extends ChartPartitionEncodings>(
  encodings: TEncodings,
) => ({
  ...encodings,
  ...(typeof encodings.row === 'string' ? { row: { field: encodings.row } } : {}),
  ...(typeof encodings.column === 'string' ? { column: { field: encodings.column } } : {}),
});

/**
 * 组装各具体图表共用的 Chart Source 外壳，归一化展示槽位与坐标系简写
 * @template TRoot 包含可选坐标系的图表根属性类型
 * @template TFields 具体图表注入的字段类型，合并时覆盖同名根字段
 * @param input 展示区域（标题、副标题、注释、来源）简写输入
 * @param root 图表根级配置字段
 * @param sourceFields 具体图表的 `type` 与 `recipe` 字段
 * @returns 规范化后的 Chart Source 对象
 */
export const chartSourceOf = <TRoot extends { coordinate?: InputChartCoordinate }, const TFields extends object>(
  input: InputChartPresentation,
  root: TRoot,
  sourceFields: TFields,
) => {
  const { title, subtitle, note, source } = input;
  const { coordinate: coordinateInput, ...sourceRoot } = root;
  const normalizedPresentation = normalizeChartPresentation({ title, subtitle, note, source });
  const coordinate = normalizeChartCoordinate(coordinateInput);

  return {
    namespace: CHART_NAMESPACE,
    ...(normalizedPresentation === undefined ? {} : { presentation: normalizedPresentation }),
    ...sourceRoot,
    ...(coordinate === undefined ? {} : { coordinate }),
    ...sourceFields,
  };
};
