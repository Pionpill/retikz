import { BuiltinShape } from '@retikz/core';
import { FieldMeasurementType } from '@retikz/data';
import { Plot, PlotAxis, PlotLegend, PlotScale, PointMark } from '@retikz/plot-react';

import { cities } from './channel-binding.data';

/** 图形参数 */
export type ChannelBindingPreviewValues = {
  xField: 'gdp' | 'life' | 'population';
  yField: 'gdp' | 'life' | 'population';
  colorSource: 'field' | 'constant';
  sizeSource: 'field' | 'constant';
  shapeSource: 'field' | 'constant';
  showLabel: boolean;
};

/** 绘制示例图形 */
export const ChannelBindingPreview = (values: ChannelBindingPreviewValues) => (
  <Plot
    rows={cities}
    model={[
      { name: 'gdp', type: FieldMeasurementType.Continuous },
      { name: 'life', type: FieldMeasurementType.Continuous },
      { name: 'population', type: FieldMeasurementType.Continuous },
      { name: 'region', type: FieldMeasurementType.Categorical },
      { name: 'abbr', type: FieldMeasurementType.Categorical },
    ]}
    width={480}
    height={320}
  >
    <PlotScale dimension="x" type="linear" domainPadding={{ kind: 'ratio', lower: 0.15, upper: 0.15 }} />
    <PlotScale dimension="y" type="linear" domainPadding={{ kind: 'ratio', lower: 0.15, upper: 0.3 }} />
    <PointMark
      encodings={{
        position: { x: { field: values.xField }, y: { field: values.yField } },
        ...(values.colorSource === 'field' ? { color: 'region' } : {}),
        ...(values.sizeSource === 'field' ? { size: 'population' } : {}),
        ...(values.shapeSource === 'field' ? { shape: 'region' } : {}),
        ...(values.showLabel ? { label: { text: 'abbr' } } : {}),
      }}
      properties={{
        ...(values.colorSource === 'constant' ? { color: '#2563eb' } : {}),
        ...(values.sizeSource === 'constant' ? { size: 12 } : {}),
        ...(values.shapeSource === 'constant' ? { shape: BuiltinShape.Circle } : {}),
        ...(values.showLabel ? { label: { position: 'top' } } : {}),
      }}
    />
    <PlotAxis dimension="x" />
    <PlotAxis dimension="y" grid />
    {values.colorSource === 'field' ? <PlotLegend channel="color" position="bottom" /> : null}
    {values.sizeSource === 'field' ? <PlotLegend channel="size" position="right" /> : null}
  </Plot>
);
