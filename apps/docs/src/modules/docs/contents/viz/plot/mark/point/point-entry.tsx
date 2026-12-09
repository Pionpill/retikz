import { Plot, PlotAxis, PlotScale, PointMark } from '@retikz/plot-react';
import type { FC } from 'react';

import { usePreviewDimensions } from '@/modules/docs/preview';

import { previewControlContract } from './point-entry.controls';
import { rows } from './point-entry.data';

/** 数据表的显式注册回退 */
export const previewControls = previewControlContract.controls;

const renderPointEntry = (width: number) => (
  <Plot rows={rows} width={width} height={220}>
    <PlotScale dimension="x" type="linear" domainPadding={{ kind: 'ratio', lower: 0.15, upper: 0.15 }} />
    <PlotScale dimension="y" type="linear" domainPadding={{ kind: 'ratio', lower: 0.15, upper: 0.15 }} />
    <PointMark encodings={{ position: { x: { field: 'gdp' }, y: { field: 'life' } } }} properties={{ size: 6 }} />
    <PlotAxis dimension="x" />
    <PlotAxis dimension="y" />
  </Plot>
);

/** 用三个点展示相同的字段绑定 */
const PointEntry: FC = () => {
  const dimensions = usePreviewDimensions();
  return renderPointEntry(Math.min(360, (dimensions?.width ?? 424) - 64));
};

/** 源码视图使用固定宽度，不读取预览尺寸 Hook */
export const previewSource = { canonicalRender: () => renderPointEntry(360) };

export default PointEntry;
