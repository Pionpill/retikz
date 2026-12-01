import { defineTheme } from '@retikz/core';
import type { ExternalDatasets } from '@retikz/data';
import type { IRPlot } from '@retikz/plot';
import { definePlotTheme } from '@retikz/plot';
import type { InputEmbedContext } from '@retikz/vanilla';
import { describe, expect, it } from 'vitest';

import { plot, plotInputEmbedAdapter, renderPlot } from '../../src';

const spec: IRPlot = plot({
  data: { reference: 'sales' },
  scales: [
    { type: 'linear', name: 'x' },
    { type: 'linear', name: 'y' },
  ],
  coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
  marks: [{ type: 'point', encodings: { position: { x: { field: 'x' }, y: { field: 'y' } } } }],
});

const data: ExternalDatasets = { sales: [{ x: 0, y: 1 }] };

const contextOf = (id: string): InputEmbedContext => ({
  id,
  kind: 'plot',
  identityPath: [id],
});

const plotTheme = definePlotTheme({
  name: 'brand',
  resolve: () => ({}),
});

describe('Plot Vanilla 运行时样式选项', () => {
  it('SSR renderPlot 传递 Core 样式定义并保持 Plot 样式定义下沉', () => {
    const theme = defineTheme({ name: 'brand', resolve: () => ({ categorical: ['#128456'] }) });
    const svg = renderPlot(spec, data, {
      theme: { name: 'brand' },
      themeDefinitions: [theme],
      definitions: { plotThemeDefinitions: [plotTheme] },
    });
    expect(svg).toContain('#128456');
  });

  it('嵌入式 plotInputEmbedAdapter 将运行时样式定义保留在贡献有效负载之外', () => {
    const contribution = plotInputEmbedAdapter.lower({ spec, datasets: data }, contextOf('panel'));

    expect(contribution).not.toHaveProperty('themeTokenDefinitions');
    expect(contribution).not.toHaveProperty('datasets');
    expect(contribution).not.toHaveProperty('makeComposites');
    expect(contribution.providerDependencies.roots).toEqual([
      { capability: 'composite', namespace: 'plot', type: 'plot' },
      { capability: 'path', name: 'ribbon' },
    ]);
    expect(contribution.providerDependencies.providers.at(-1)?.key).toEqual({
      capability: 'composite',
      namespace: 'plot',
      type: 'plot',
    });
  });
});
