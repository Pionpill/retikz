import { FieldMeasurementType } from '@retikz/data';
import { Plot, PlotAxis, PlotScale, PointMark } from '@retikz/plot-react';

import { positionRows } from './builtin-position.data';

/** 图形参数 */
export type BuiltinPositionPreviewValues = {
  xField: 'month' | 'sales' | 'profit' | 'orders' | 'averageOrder';
  yField: 'month' | 'sales' | 'profit' | 'orders' | 'averageOrder';
};

/** 绘制示例图形 */
export const BuiltinPositionPreview = (
  values: BuiltinPositionPreviewValues,
  dimensions?: { width: number; height: number },
) => (
  <Plot
    style={
      dimensions
        ? { width: 'auto', height: 'auto', maxWidth: dimensions.width, maxHeight: dimensions.height }
        : undefined
    }
    rows={positionRows}
    model={[
      { name: 'month', type: FieldMeasurementType.Categorical },
      { name: 'sales', type: FieldMeasurementType.Continuous },
      { name: 'profit', type: FieldMeasurementType.Continuous },
      { name: 'orders', type: FieldMeasurementType.Continuous },
      { name: 'averageOrder', type: FieldMeasurementType.Continuous },
    ]}
    coordinate={{ type: 'cartesian2D' }}
    width={400}
    height={260}
  >
    {values.xField !== 'month' ? (
      <PlotScale dimension="x" type="linear" domainPadding={{ kind: 'ratio', lower: 0.15, upper: 0.15 }} />
    ) : null}
    {values.yField !== 'month' ? (
      <PlotScale dimension="y" type="linear" domainPadding={{ kind: 'ratio', lower: 0.15, upper: 0.15 }} />
    ) : null}
    <PointMark
      encodings={{ position: { x: { field: values.xField }, y: { field: values.yField } } }}
      properties={{ size: 8, fill: '#2563eb' }}
    />
    <PlotAxis dimension="x" />
    <PlotAxis dimension="y" grid />
  </Plot>
);
