import type { IRScene } from '@retikz/core';
import { resolveCoreProviderDependencies } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { BranchDiagramSchema, createBranchDiagramProviderContribution } from '../../src/branch';
import { resolveBranchDiagram } from '../../src/branch/resolve';
import { compileTestResult } from '../helpers/compilation';

const compile = (source: Record<string, unknown>) =>
  compileTestResult(
    {
      version: 1,
      type: 'scene',
      children: [BranchDiagramSchema.parse({ namespace: 'diagram', type: 'branch', ...source })],
    },
    {
      ...resolveCoreProviderDependencies({ contributions: [createBranchDiagramProviderContribution()] }),
      padding: 0,
      measureText: text => ({ width: text.length * 8, height: 10, ascent: 8, descent: 2 }),
    },
  );

describe('分支编译', () => {
  it('共用段比较真正绘制的虚线，不因次序改变外观', () => {
    const render = (patterns: Array<Array<number>>) =>
      compile({
        nodes: [{ id: 'a' }, { id: 'b' }],
        branches: patterns.map((dashPattern, i) => ({ id: String(i), nodes: ['a', 'b'], style: { dashPattern } })),
      });
    expect(() =>
      render([
        [3, 2],
        [8, 4],
      ]),
    ).toThrow(/conflict/i);
    expect(() =>
      render([
        [8, 4],
        [3, 2],
      ]),
    ).toThrow(/conflict/i);
    expect(() =>
      render([
        [3, 2],
        [3, 2],
      ]),
    ).not.toThrow();
  });
  it('直接类型化输入补全布局与标记默认，保留显式零间距', () => {
    const resolved = resolveBranchDiagram({
      namespace: 'diagram',
      type: 'branch',
      nodes: [{ id: 'a' }],
      branches: [{ id: 'main', nodes: ['a'] }],
      layout: { nodeGap: 0 },
    });

    expect(resolved.layout).toEqual({ direction: 'right', nodeGap: 0, laneGap: 48 });
    expect(resolved.nodes[0]).toMatchObject({
      id: 'a',
      shape: 'circle',
      layout: { minimumSize: 10, padding: 0, margin: 0 },
    });
  });

  it('使用组装的参考产物编译共享分叉和合并节点', () => {
    const result = compile({
      nodes: ['a', 'b', 'c'].map(id => ({ id, labels: [{ text: `label-${id}` }] })),
      branches: [
        { id: 'main', nodes: ['a', 'c'] },
        { id: 'feature', nodes: ['a', 'b', 'c'] },
      ],
      mainBranch: 'main',
      presentation: { title: { text: 'Roadmap' } },
    });

    expect(result.artifacts.length).toBeGreaterThan(0);
    expect(JSON.stringify(result.scene)).toContain('label-b');
  });

  it.each([
    { nodes: [{ id: 'a' }], branches: [{ id: 'x', nodes: ['a'] }], mainBranch: 'missing' },
    {
      nodes: [{ id: 'a' }],
      branches: [
        { id: 'x', nodes: ['a'] },
        { id: 'x', nodes: ['a'] },
      ],
    },
    { nodes: [{ id: 'a' }, { id: 'a' }], branches: [{ id: 'x', nodes: ['a'] }] },
    { nodes: [{ id: 'a' }], branches: [{ id: 'x', nodes: ['missing'] }] },
    {
      nodes: [{ id: 'a' }, { id: 'b' }],
      branches: [
        { id: 'x', nodes: ['a', 'b'] },
        { id: 'y', nodes: ['b', 'a'] },
      ],
    },
    { nodes: [{ id: 'a' }, { id: 'b' }], branches: [{ id: 'x', nodes: ['a'] }] },
    { nodes: [{ id: 'a' }], branches: [{ id: 'x', nodes: ['a', 'a'] }] },
  ])('拒绝无效拓扑 %j', source => expect(() => compile(source)).toThrow());

  it('拒绝冲突的共享段外观', () => {
    expect(() =>
      compile({
        nodes: [{ id: 'a' }, { id: 'b' }],
        branches: [
          { id: 'x', nodes: ['a', 'b'], style: { stroke: 'red' } },
          { id: 'y', nodes: ['a', 'b'], style: { stroke: 'blue' } },
        ],
      }),
    ).toThrow();
  });
});

it('Branch 自身和父 Scope 的相同标签默认值产生等价几何产物', () => {
  const defaults = { node: { label: { font: { size: 32 } } } };
  const definition = resolveCoreProviderDependencies({ contributions: [createBranchDiagramProviderContribution()] });
  const source = BranchDiagramSchema.parse({
    namespace: 'diagram',
    type: 'branch',
    nodes: [{ id: 'a', labels: [{ text: 'large' }] }],
    branches: [{ id: 'main', nodes: ['a'] }],
  });
  const run = (children: IRScene['children']) =>
    compileTestResult({ type: 'scene', version: 1, children }, definition).artifacts.find(
      item => item.namespace === 'diagram' && item.type === 'branch',
    )?.value;
  const expected = run([{ type: 'scope', defaults, children: [source] }]);
  expect(expected).toBeDefined();
  expect(run([{ ...source, defaults }])).toEqual(expected);
});
