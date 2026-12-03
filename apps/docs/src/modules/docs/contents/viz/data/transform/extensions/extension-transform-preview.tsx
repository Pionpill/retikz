import type { IRDataModel } from '@retikz/data';
import {
  defineTransformImplementation,
  FieldMeasurementType,
  DataTransformBindingClass,
  DataTransformFieldEffect,
  DataTransformPhase,
  defineTransform,
} from '@retikz/data';
import { Plot, PlotAxis, PlotScale, PlotTransform, PointMark } from '@retikz/plot-react';
import { z } from 'zod';

import { customTransformRows } from './extension-transform.data';

type ExtensionTransformValues = {
  factor: number;
};

/** 按 JSON-safe factor 生成派生字段的自定义 transform */
export const scaleField = defineTransform({
  kind: 'scale-field',
  paramsSchema: z.strictObject({
    field: z.string().min(1).describe('Input field read from each row'),
    as: z.string().min(1).describe('Output field written to each row'),
    factor: z.number().positive().describe('Serializable multiplication factor'),
  }),
  inputFields: operation => [operation.params.field],
  outputModel: operation => ({
    kind: 'preserve',
    outputs: [{ field: operation.params.as, type: FieldMeasurementType.Continuous }],
  }),
  schedule: {
    phase: DataTransformPhase.FieldDerive,
    bindingClass: DataTransformBindingClass.Field,
    fieldEffect: DataTransformFieldEffect.Preserve,
  },
});

/** scaleField的本地计算实现 */
export const scaleFieldImplementation = defineTransformImplementation({
  definition: scaleField,
  apply: (rows, operation) =>
    rows.map(row => ({
      ...row,
      [operation.params.as]: Number(row[operation.params.field]) * operation.params.factor,
    })),
});

const model: IRDataModel = [
  { name: 'x', type: 'continuous' },
  { name: 'y', type: 'continuous' },
];

/** 按受控倍数构造自定义 scale-field operation */
export const scaleFieldOperationOf = (values: ExtensionTransformValues) =>
  ({
    kind: 'scale-field',
    params: {
      field: 'x',
      as: 'scaledX',
      factor: values.factor,
    },
  }) as const;

/** 在固定 x 域中对照原值与受控 transform 输出 */
export const renderExtensionTransformPreview = (values: ExtensionTransformValues) => (
  <Plot
    rows={customTransformRows}
    model={model}
    width={420}
    height={260}

    style={{ maxWidth: '100%', height: 'auto' }}
    definitions={{ transforms: [scaleField] }}
    implementations={{ transforms: [scaleFieldImplementation] }}
  >
    <PlotTransform operation={{ ...scaleFieldOperationOf(values) }} />
    <PlotScale dimension="x" type="linear" domain={[0, 16]} />
    <PointMark
      encodings={{ position: { x: { field: 'x' }, y: { field: 'y' } } }}
      properties={{ fill: '#94a3b8', opacity: { overall: 0.7 }, size: 5 }}
    />
    <PointMark
      encodings={{ position: { x: { field: 'scaledX' }, y: { field: 'y' } } }}
      properties={{ fill: '#2563eb', size: 7 }}
    />
    <PlotAxis dimension="x" />
    <PlotAxis dimension="y" grid />
  </Plot>
);
