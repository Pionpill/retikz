// @vitest-environment jsdom
import type { DataTransformImplementationProvider } from '@retikz/data';
import { createDataTransformExecutor } from '@retikz/data';
import { preparePlotData, PlotSchema } from '@retikz/plot';
import { Layout } from '@retikz/react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { act } from 'react-dom/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Plot, resolvePlotAuthoring } from '../src';

const rows = [
  { x: 1, y: 2 },
  { x: 2, y: 4 },
];

const spec = () =>
  PlotSchema.parse({
    namespace: 'plot',
    type: 'plot',
    data: { reference: 'rows' },
    dataExecution: { mode: 'external', external: 'fixture' },
    scales: [
      { name: 'x', type: 'linear', domain: [0, 3] },
      { name: 'y', type: 'linear', domain: [0, 1] },
    ],
    coordinate: { type: 'cartesian2D', x: 'x', y: 'y' },
    transform: [{ operation: { kind: 'normalize', params: { field: 'y', as: 'ratio' } } }],
    marks: [
      {
        type: 'point',
        encodings: { position: { x: { field: 'x' }, y: { field: 'ratio' } } },
      },
    ],
  });

const fixture = () => {
  const execute = vi.fn();
  const provider: DataTransformImplementationProvider<never> = {
    resolve: stage => ({
      kind: 'supported',
      implementation: {
        definition: stage.definition,
        execute: async input => {
          await Promise.resolve();
          if (input.kind !== 'result') throw new Error('fixture requires canonical result');

          execute();

          return { rows: input.result.rows.map(row => ({ ...row, ratio: 0.75 })), model: stage.outputModel };
        },
      },
    }),
  };

  return { execute, executor: createDataTransformExecutor({ externalProviders: [{ name: 'fixture', provider }] }) };
};

describe('Plot 客户端异步准备', () => {
  beforeEach(() => {
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it('呈现实际的 Promise 输出并在提交后提供相同的准备行', async () => {
    const { executor, execute } = fixture();
    const plot = spec();
    const task = await preparePlotData(plot, {
      dataBindings: { rows: { kind: 'rows', rows } },
      dataTransformExecutor: executor,
      lineage: {},
    });
    const preparedData = await task.execute();
    const onLineage = vi.fn();
    renderToStaticMarkup(<Plot spec={plot} preparedData={preparedData} onLineage={onLineage} />);
    expect(onLineage).not.toHaveBeenCalled();
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(
        <Plot
          spec={plot}
          preparedData={preparedData}
          lineage={{ rowValues: { fields: ['ratio'], maxRows: 2 } }}
          onLineage={onLineage}
        />,
      );
      await Promise.resolve();
    });

    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(container.querySelectorAll('ellipse')).toHaveLength(2);
    expect(new Set([...container.querySelectorAll('ellipse')].map(point => point.getAttribute('cy'))).size).toBe(1);
    expect(onLineage).toHaveBeenCalledOnce();
    expect(JSON.stringify(onLineage.mock.calls[0])).toContain('0.75');
    expect(execute).toHaveBeenCalledOnce();

    const replacement = vi.fn();
    await act(() => root.render(<Plot spec={plot} preparedData={preparedData} onLineage={replacement} />));
    expect(replacement).toHaveBeenCalledOnce();
    expect(onLineage).toHaveBeenCalledOnce();
    await act(() =>
      root.render(<Plot spec={plot} preparedData={preparedData} lineage={false} onLineage={replacement} />),
    );
    expect(replacement).toHaveBeenCalledOnce();
    expect(execute).toHaveBeenCalledOnce();
    act(() => root.unmount());
  });

  it('同一 Layout 同步提交本地行和外部已完成的 Plot', async () => {
    const { executor, execute } = fixture();
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    const plot = spec();
    const task = await preparePlotData(plot, {
      dataBindings: { rows: { kind: 'rows', rows: [rows[0]] } },
      dataTransformExecutor: executor,
    });
    const preparedData = await task.execute();
    await act(async () => {
      root.render(
        <Layout>
          <Plot spec={{ ...plot, dataExecution: { mode: 'builtin' } }} datasets={{ rows }} />
          <Plot spec={plot} preparedData={preparedData} position={[24, 12]} />
        </Layout>,
      );
      await Promise.resolve();
    });

    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(container.querySelectorAll('ellipse')).toHaveLength(3);
    expect(execute).toHaveBeenCalledOnce();

    act(() => root.unmount());
  });

  it('拒绝根执行槽的两个声明，而不是添加新的覆盖级别', () => {
    expect(() =>
      resolvePlotAuthoring({ spec: spec(), datasets: { rows }, dataExecution: { mode: 'builtin' } }),
    ).toThrow(/both spec and root props/);
  });
});
