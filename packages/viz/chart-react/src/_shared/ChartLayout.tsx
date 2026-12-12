import type { IRChartSource } from '@retikz/chart';
import type { FC } from 'react';

import { ChartDisplayName } from '../display-name';

type ChartSourceLayout = NonNullable<IRChartSource['layout']>;

/** `ChartLayout` 声明组件的属性 */
export type ChartLayoutProps = Readonly<{
  /** 独立渲染时的宿主宽度；未传 `layout` 时同时写入 Chart Source 布局，嵌入外层 `<Layout>` 时不可使用 */
  width?: ChartSourceLayout['width'];
  /** 独立渲染时的宿主高度；未传 `layout` 时同时写入 Chart Source 布局，嵌入外层 `<Layout>` 时不可使用 */
  height?: ChartSourceLayout['height'];
  /** 完整的 Chart Source 布局配置（宽高、内边距与槽位间距），传入后直接作为源布局且与 `width` / `height` 相互独立 */
  layout?: ChartSourceLayout;
}>;

/** 声明图表的外层布局与独立宿主尺寸，作为具体图表组件的直接子声明使用 */
export const ChartLayout: FC<ChartLayoutProps> = () => null;
ChartLayout.displayName = ChartDisplayName.ChartLayout;
