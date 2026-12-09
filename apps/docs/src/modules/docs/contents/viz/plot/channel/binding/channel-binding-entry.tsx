import { Plot, PlotAxis, PlotScale, PointMark } from '@retikz/plot-react';
import type { FC } from 'react';

import { usePreviewDimensions } from '@/modules/docs/preview';

const rows = [
  { gdp: 400, life: 76, region: 'A', population: 8 },
  { gdp: 900, life: 81, region: 'B', population: 16 },
  { gdp: 1600, life: 84, region: 'A', population: 28 },
];

const renderChannelBindingEntry = (width: number) => (
  <Plot rows={rows} width={width} height={220}>
    <PlotScale dimension="x" type="linear" domainPadding={{ kind: 'ratio', lower: 0.15, upper: 0.15 }} />
    <PlotScale dimension="y" type="linear" domainPadding={{ kind: 'ratio', lower: 0.15, upper: 0.15 }} />
    <PointMark
      encodings={{ position: { x: { field: 'gdp' }, y: { field: 'life' } }, color: 'region', size: 'population' }}
    />
    <PlotAxis dimension="x" />
    <PlotAxis dimension="y" />
  </Plot>
);

/** 用三个点展示相同的字段绑定 */
const ChannelBindingEntry: FC = () => {
  const dimensions = usePreviewDimensions();
  return renderChannelBindingEntry(Math.min(360, (dimensions?.width ?? 424) - 64));
};

/** 源码视图使用固定宽度，不读取预览尺寸 Hook */
export const previewSource = { canonicalRender: () => renderChannelBindingEntry(360) };

export default ChannelBindingEntry;
