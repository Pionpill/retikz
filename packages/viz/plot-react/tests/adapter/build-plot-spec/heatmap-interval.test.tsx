import { PlotSchema } from '@retikz/plot';
import { describe, expect, it } from 'vitest';

import { buildPlotIR } from '../../../src/adapter';
import { IntervalMark } from '../../../src/components/marks';
import { PlotScale } from '../../../src/components/scales';

describe('buildPlotIR heatmap interval mark（ADR-02 双 band，显式 bounds）', () => {
  const bandBounds = { x: { kind: 'band' }, y: { kind: 'band' } } as const;

  it('heatmap-react-build-plot-spec：显式双 band bounds → interval IR + 双 band 推断', () => {
    const spec = buildPlotIR(
      <IntervalMark
        encodings={{ color: 'value', position: { x: { field: 'rowKey' }, y: { field: 'colKey' } } }}
        properties={{ bounds: bandBounds }}
      />,
      '__plot',
      { deferPositionScaleInference: false },
    );

    expect(spec.marks).toEqual([
      {
        type: 'interval',
        encodings: {
          color: { field: 'value', scale: '__color' },
          position: { x: { field: 'rowKey' }, y: { field: 'colKey' } },
        },
        properties: { bounds: { x: { kind: 'band' }, y: { kind: 'band' } } },
      },
    ]);

    // band×band bounds → x / y 双轴强制 band scale
    expect(spec.scales).toContainEqual({ type: 'band', name: '__x' });
    expect(spec.scales).toContainEqual({ type: 'band', name: '__y' });
    expect(spec.coordinate).toEqual({ type: 'cartesian2D', x: '__x', y: '__y' });
  });

  it('heatmap 缺 color → 纯网格（无 color 编码），仍双 band', () => {
    const spec = buildPlotIR(
      <IntervalMark
        encodings={{ position: { x: { field: 'day' }, y: { field: 'hour' } } }}
        properties={{ bounds: bandBounds }}
      />,
      '__plot',
      { deferPositionScaleInference: false },
    );

    expect(spec.marks[0]).toEqual({
      type: 'interval',
      encodings: { position: { x: { field: 'day' }, y: { field: 'hour' } } },
      properties: { bounds: { x: { kind: 'band' }, y: { kind: 'band' } } },
    });
    expect(spec.scales).toContainEqual({ type: 'band', name: '__x' });
    expect(spec.scales).toContainEqual({ type: 'band', name: '__y' });
  });

  it('热图显式带比例在强制尺寸上向前填充', () => {
    const spec = buildPlotIR(
      <>
        <IntervalMark
          encodings={{ position: { x: { field: 'rowKey' }, y: { field: 'colKey' } } }}
          properties={{ bounds: bandBounds }}
        />
        <PlotScale dimension="y" type="band" paddingInner={0.2} paddingOuter={0} />
      </>,
      '__plot',
    );

    expect(spec.scales).toContainEqual({
      type: 'band',
      name: '__y',
      paddingInner: 0.2,
      paddingOuter: 0,
    });
  });

  it('heatmap + 显式 <PlotScale dimension="y"> → fail-loud（y 由 band bounds 强制 band）', () => {
    expect(() =>
      buildPlotIR(
        <>
          <IntervalMark
            encodings={{ color: 'value', position: { x: { field: 'rowKey' }, y: { field: 'colKey' } } }}
            properties={{ bounds: bandBounds }}
          />
          <PlotScale dimension="y" type="linear" />
        </>,
        '__plot',
      ),
    ).toThrow(/band y scale/i);
  });

  it('heatmap 装配产物过 PlotSchema', () => {
    const spec = buildPlotIR(
      <IntervalMark
        encodings={{ color: 'value', position: { x: { field: 'rowKey' }, y: { field: 'colKey' } } }}
        properties={{ bounds: bandBounds }}
      />,
      '__plot',
    );

    expect(() => PlotSchema.parse(spec)).not.toThrow();
  });
});
