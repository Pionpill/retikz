import type { IRChartPlotExtension } from '@retikz/chart';
import type { FC, ReactNode } from 'react';

import { ChartDisplayName } from '../display-name';

/** `ChartExtension` 声明组件的属性 */
export type ChartExtensionProps = Readonly<
  IRChartPlotExtension & {
    /** 可选的 Plot React 子声明组件、数组或透明 Fragment */
    children?: ReactNode;
  }
>;

/** 在图表中显式补充 Plot 级配置（如额外图元、比例尺、变换、坐标轴或图例），作为具体图表组件的直接子声明使用 */
export const ChartExtension: FC<ChartExtensionProps> = () => null;
ChartExtension.displayName = ChartDisplayName.ChartExtension;
