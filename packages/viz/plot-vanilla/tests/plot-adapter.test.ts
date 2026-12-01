import { compileLayers } from '@retikz/vanilla';
import type { InputEmbedContext } from '@retikz/vanilla';
import { compileToScene, layerFromInput, normalizeScene, renderToSvg, scene } from '@retikz/vanilla';
import { describe, expect, it } from 'vitest';

import { embedPlot, plot, plotInputEmbedAdapter, normalizePlotSource } from '../src';

const contextOf = (id: string): InputEmbedContext => ({
  id,
  kind: 'plot',
  identityPath: [id],
});

const salesSpec = (id?: string) =>
  plot({
    ...(id !== undefined ? { id } : {}),
    data: { reference: 'sales' },
    scales: [
      { type: 'band', name: 'x' },
      { type: 'linear', name: 'y' },
    ],
    coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
    marks: [
      {
        type: 'interval',
        id: 'bars',
        encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } },
      },
    ],
  });

const salesInput = (id?: string) => ({
  ...(id === undefined ? {} : { id }),
  data: { reference: 'sales' },
  scales: [
    { type: 'band' as const, name: 'x' },
    { type: 'linear' as const, name: 'y' },
  ],
  coordinate: { type: 'cartesian2D' as const, x: 'x', y: 'y' },
  marks: [
    {
      type: 'interval' as const,
      id: 'bars',
      encodings: { position: { x: { field: 'month' }, y: { field: 'revenue' } } },
    },
  ],
});

const datasets = {
  sales: [
    { month: 'Jan', revenue: 10 },
    { month: 'Feb', revenue: 14 },
  ],
};

describe('Plot Vanilla Tier2 适配器', () => {
  it('normalizePlotSource 只归一化显式 input 并原样返回显式 IR', () => {
    const spec = salesSpec('sales');

    expect(normalizePlotSource({ spec })).toBe(spec);
    expect(normalizePlotSource({ input: salesInput('sales') })).toMatchObject({
      namespace: 'plot',
      type: 'plot',
      id: 'sales',
    });
  });

  it('在 adapter 内将 Plot authoring Input 归一为 Core contribution', () => {
    const input = { input: salesInput('sales'), datasets };

    expect(input.input).not.toHaveProperty('namespace');
    expect(input.input).not.toHaveProperty('type');
    expect(plotInputEmbedAdapter.lower(input, contextOf('panel')).node).toMatchObject({
      namespace: 'plot',
      type: 'plot',
      id: 'sales',
    });
  });

  it('显式 IRPlot source 直接复用原 IR 对象', () => {
    const spec = salesSpec('sales');
    const contribution = plotInputEmbedAdapter.lower({ spec, datasets }, contextOf('panel'));

    expect(contribution.node).toBe(spec);
  });

  it('公开一个 Plot 拥有的贡献生成器以获取完整的 IRplot 输入', () => {
    const spec = salesSpec('sales');
    const result = plotInputEmbedAdapter.lower(
      { spec, datasets, lowerOptions: { layout: { width: 360, height: 200 } } },
      contextOf('panel'),
    );

    expect(result.node).toEqual({ ...spec, width: 360, height: 200 });
    expect(result.providerDependencies.roots).toEqual([
      { capability: 'composite', namespace: 'plot', type: 'plot' },
      { capability: 'path', name: 'ribbon' },
    ]);
    expect(result.providerDependencies.providers.map(item => item.key)).toEqual([
      { capability: 'shape', name: 'sector' },
      { capability: 'shape', name: 'contour' },
      { capability: 'composite', namespace: 'standard', type: 'legend' },
      { capability: 'path', name: 'ribbon' },
      { capability: 'composite', namespace: 'plot', type: 'plot' },
    ]);
    expect(result.providerDependencies.providers).toHaveLength(5);
    expect(result.providerDependencies.providers[4]).toMatchObject({
      key: { capability: 'composite', namespace: 'plot', type: 'plot' },
      dependencies: [
        { capability: 'shape', name: 'sector' },
        { capability: 'shape', name: 'contour' },
        { capability: 'composite', namespace: 'standard', type: 'legend' },
      ],
    });
  });

  it('经 scene/layer runtime 渲染 Plot embed', () => {
    const spec = salesSpec('sales');
    const input = structuredClone(spec);
    const layerScene = scene([embedPlot({ spec }, datasets, { layout: { width: 360, height: 200 } })]);
    const layers = [layerFromInput({ name: 'chart', scene: layerScene })];
    const [compiled] = compileLayers(layers);
    const svg = renderToSvg(compiled.result.scene, {
      output: { width: 360, height: 200 },
    });

    expect(svg).toContain('<rect');
    expect(spec).toEqual(input);
    expect(compiled.name).toBe('chart');
  });

  it('保持 lineage 在 IRPlot、Core IR 与 Scene meta 之外', () => {
    const inputScene = scene([embedPlot({ spec: salesSpec('sales') }, datasets)]);
    const normalized = normalizeScene(inputScene);

    expect(JSON.stringify(normalized.ir)).not.toContain('lineage');
    expect(renderToSvg(compileToScene(inputScene).scene)).not.toContain('lineage');
  });

  it('保留显式 root identity 且不为匿名 spec 派生 id', () => {
    const named = salesSpec('sales');
    const anonymous = salesSpec();

    expect(plotInputEmbedAdapter.lower({ spec: named, datasets }, contextOf('panel')).node).toMatchObject({
      id: 'sales',
    });
    expect(plotInputEmbedAdapter.lower({ spec: anonymous, datasets }, contextOf('panel')).node).not.toHaveProperty(
      'id',
    );
    expect(named.id).toBe('sales');
    expect(anonymous.id).toBeUndefined();

    const contribution = plotInputEmbedAdapter.lower(
      {
        spec: salesSpec('sales'),
        datasets,
        panel: {
          position: [24, 12],
          transforms: [{ kind: 'scale', x: 0.5, y: 0.5 }],
          zIndex: 3,
        },
      },
      contextOf('panel'),
    );

    expect(contribution.node).toMatchObject({
      type: 'scope',
      position: [24, 12],
      transforms: [{ kind: 'scale', x: 0.5, y: 0.5 }],
      zIndex: 3,
      children: [{ id: 'sales' }],
    });
  });

  it('同一 adapter 的多个 lower 贡献完整依赖闭包并复用稳定 provider maker', () => {
    const spec = salesSpec();
    const first = plotInputEmbedAdapter.lower({ spec, datasets }, contextOf('first'));
    const second = plotInputEmbedAdapter.lower({ spec, datasets }, contextOf('second'));

    expect(first).not.toHaveProperty('datasets');
    expect(first).not.toHaveProperty('makeComposites');
    expect(first.providerDependencies.roots).toEqual([
      { capability: 'composite', namespace: 'plot', type: 'plot' },
      { capability: 'path', name: 'ribbon' },
    ]);
    expect(first.providerDependencies.providers.map(provider => provider.key)).toEqual([
      { capability: 'shape', name: 'sector' },
      { capability: 'shape', name: 'contour' },
      { capability: 'composite', namespace: 'standard', type: 'legend' },
      { capability: 'path', name: 'ribbon' },
      { capability: 'composite', namespace: 'plot', type: 'plot' },
    ]);
    expect(first.providerDependencies.providers).toHaveLength(5);
    expect(first.providerDependencies.providers[4]?.key).toEqual({
      capability: 'composite',
      namespace: 'plot',
      type: 'plot',
    });
    expect(first.providerDependencies.providers[4]?.dependencies).toEqual([
      { capability: 'shape', name: 'sector' },
      { capability: 'shape', name: 'contour' },
      { capability: 'composite', namespace: 'standard', type: 'legend' },
    ]);
    expect(first.providerDependencies.providers[4]?.makeDefinition).toBe(
      second.providerDependencies.providers[4]?.makeDefinition,
    );
  });

  it('缺失 dataset reference 时 fail-loud', () => {
    const inputScene = scene([embedPlot({ spec: salesSpec() }, {})]);

    expect(() => renderToSvg(compileToScene(inputScene).scene)).toThrow(/sales/i);
  });

  it('重用 Source id 并保留匿名 Source 而不发明 id', () => {
    const named = salesSpec('sales');
    const anonymous = salesSpec();

    expect(embedPlot({ spec: named }, datasets)).toMatchObject({ id: 'sales', props: { spec: named } });
    expect(embedPlot({ spec: anonymous }, datasets)).not.toHaveProperty('id');
    expect(plotInputEmbedAdapter.lower({ spec: anonymous, datasets }, contextOf('runtime')).node).not.toHaveProperty(
      'id',
    );
  });
});
