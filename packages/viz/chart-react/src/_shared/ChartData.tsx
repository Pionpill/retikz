import type { IRChartSource } from '@retikz/chart';
import type { DataRecord } from '@retikz/data';
import type { FC } from 'react';

import { ChartDisplayName } from '../display-name';

/** `ChartData` 声明组件的属性 */
export type ChartDataProps = Readonly<{
  /** 图表使用的运行时数据行数组 */
  rows: Array<DataRecord>;
  /**
   * 图表引用的数据集名称
   * @default 'chart.data'
   */
  reference?: IRChartSource['data']['reference'];
  /** 可选的字段语义数据模型 */
  model?: IRChartSource['data']['model'];
}>;

/** 声明图表的数据行、数据集引用与字段模型，作为具体图表组件的直接子声明使用 */
export const ChartData: FC<ChartDataProps> = () => null;
ChartData.displayName = ChartDisplayName.ChartData;
