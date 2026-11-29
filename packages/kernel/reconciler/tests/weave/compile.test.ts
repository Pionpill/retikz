import type { IRPathBase, IRScene, IRScope, ScenePrimitive } from '@retikz/core';
import { definePath, PathSchema } from '@retikz/core';
import { encodePropertyPath } from '@retikz/foundation';
import type { CompileProvenanceSnapshot } from '@retikz/reconciler';
import { describe, expect, it } from 'vitest';
import { literal } from 'zod';

import { readWeaveCurrent, WeaveManager } from '../../src/weave';
import { compileTestResult, compileTestSnapshot } from '../helpers/compilation';

const readEmissions = (provenance: CompileProvenanceSnapshot) =>
  [...provenance.ownerMap.values()]
    .flatMap(owner => owner.emissions)
    .sort((left, right) =>
      encodePropertyPath(left.primitivePath).localeCompare(encodePropertyPath(right.primitivePath)),
    );

const scene: IRScene = {
  type: 'scene',
  version: 1,
  children: [
    {
      type: 'path',
      children: [
        { type: 'step', kind: 'move', to: { id: 'a' } },
        { type: 'step', kind: 'line', to: { id: 'b' } },
      ],
    },
    { type: 'scope', position: [20, 10], children: [{ type: 'node', id: 'a', position: [0, 0], text: 'A' }] },
    { type: 'scope', position: [120, 50], children: [{ type: 'coordinate', id: 'b', position: [0, 0] }] },
  ],
};

describe('Weave 编译构建', () => {
  it.each([0, 7])('外层 Scene 留白 %s 与全量编译一致', padding => {
    const prepared = new WeaveManager(scene, { padding }).mount();
    expect(prepared.compilation.result).toEqual(compileTestResult(scene, { padding }));
  });

  it('保留跨 Scope 延后路径、声明结构和完整来源', () => {
    const preparedManager = new WeaveManager(scene, {}, { captureProvenance: true });
    const prepared = preparedManager.mount();
    expect(prepared.compilation.result).toEqual(compileTestResult(scene));
    expect(preparedManager.root.pending).toBeNull();
    expect(readWeaveCurrent(preparedManager.root).children.every(node => node.pending === null)).toBe(true);
    expect(readWeaveCurrent(preparedManager.root).children.map(node => node.type)).toEqual(['path', 'scope', 'scope']);
    expect(readWeaveCurrent(preparedManager.root).scopeIds.size).toBe(3);
    expect(
      readWeaveCurrent(preparedManager.root).children.every(
        node => node.type !== 'composite' && readWeaveCurrent(node).compile !== undefined,
      ),
    ).toBe(true);
    expect(readEmissions(prepared.compilation.provenance!).map(entry => entry.primitivePath)).toEqual(
      readEmissions(compileTestSnapshot(scene, {}, { captureProvenance: true }).provenance!).map(
        entry => entry.primitivePath,
      ),
    );
    expect(readWeaveCurrent(readWeaveCurrent(preparedManager.root).children[0]).dependencies.size).toBe(2);
    expect(scene.children[1]).not.toHaveProperty('id');
  });

  it('失败的新候选不改变此前树、索引和已完成输出', () => {
    const previousManager = new WeaveManager(scene, {}, { captureProvenance: true });
    const previous = previousManager.mount();
    const output = JSON.stringify(previous.compilation.result);
    const nodes = [...readWeaveCurrent(previousManager.root).scopeIds.values()];
    expect(() =>
      new WeaveManager({
        ...scene,
        children: [{ type: 'coordinate', id: 'bad', position: { direction: 'right', of: 'absent' } }],
      }).mount(),
    ).toThrow();
    expect(JSON.stringify(previous.compilation.result)).toBe(output);
    expect([...readWeaveCurrent(previousManager.root).scopeIds.values()]).toEqual(nodes);
  });

  it('Scope 局部名称与匿名包络使用 Core 规则', () => {
    const input: IRScene = {
      type: 'scene',
      version: 1,
      children: [
        { type: 'node', id: 'a', position: [0, 0] },
        {
          type: 'scope',
          id: 'outer',
          children: [
            {
              type: 'scope',
              localNamespace: true,
              children: [
                { type: 'node', id: 'a', position: [50, 20] },
                {
                  type: 'path',
                  children: [
                    { type: 'step', kind: 'move', to: { id: 'a' } },
                    { type: 'step', kind: 'line', to: [80, 20] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    expect(new WeaveManager(input).mount().compilation.result).toEqual(compileTestResult(input));
  });
});

describe('Weave 与 Core 可观察等价', () => {
  const inputs: Array<IRScene> = [
    {
      type: 'scene',
      version: 1,
      children: [
        { type: 'node', id: 'same', position: [0, 0] },
        { type: 'node', id: 'same', position: [80, 20] },
        {
          type: 'path',
          children: [
            { type: 'step', kind: 'move', to: { id: 'same' } },
            { type: 'step', kind: 'line', to: [0, 0] },
          ],
        },
      ],
    },
    {
      type: 'scene',
      version: 1,
      children: [
        {
          type: 'scope',
          id: 's',
          position: [30, 50],
          transforms: [{ kind: 'rotate', degrees: 30 }],
          children: [
            { type: 'node', id: 'a', aliasIds: ['alias'], position: [10, 20], text: 'A', zIndex: 2 },
            {
              type: 'path',
              zIndex: -1,
              children: [
                { type: 'step', kind: 'move', to: { id: 'alias' } },
                { type: 'step', kind: 'line', to: [80, 30] },
              ],
            },
          ],
        },
        {
          type: 'path',
          children: [
            { type: 'step', kind: 'move', to: { id: 's' } },
            { type: 'step', kind: 'line', to: { id: 'a' } },
          ],
        },
      ],
    },
    {
      type: 'scene',
      version: 1,
      children: [
        {
          type: 'scope',
          position: [30, 40],
          children: [
            { type: 'scope', position: [10, 20], children: [{ type: 'node', id: 'a', position: [5, 10] }] },
            { type: 'node', id: 'b', position: { direction: 'right', of: 'a' } },
          ],
        },
      ],
    },
    {
      type: 'scene',
      version: 1,
      children: [
        {
          type: 'path',
          children: [
            { type: 'step', kind: 'move', to: { id: 'missing' } },
            { type: 'step', kind: 'line', to: [10, 20] },
          ],
        },
      ],
    },
  ];
  it.each(inputs)('保持引用、变换、排序、诊断与发射归属', input => {
    const full = compileTestSnapshot(input, {}, { captureProvenance: true });
    const weave = new WeaveManager(input, {}, { captureProvenance: true }).mount().compilation;
    expect(weave.result).toEqual(full.result);
    expect(weave.diagnostics).toEqual(full.diagnostics);
    expect(
      readEmissions(weave.provenance!).map(({ primitivePath, role, ordinal }) => ({ primitivePath, role, ordinal })),
    ).toEqual(
      readEmissions(full.provenance!).map(({ primitivePath, role, ordinal }) => ({ primitivePath, role, ordinal })),
    );
  });
});

it('嵌套旋转缩放后的引用、渐变资源与观察结果保持同版本', () => {
  const input: IRScene = {
    type: 'scene',
    version: 1,
    children: [
      {
        type: 'scope',
        position: [50, 60],
        transforms: [{ kind: 'rotate', degrees: 25 }],
        children: [
          {
            type: 'scope',
            position: [15, 25],
            transforms: [{ kind: 'scale', x: 2, y: 3 }],
            children: [
              {
                type: 'node',
                id: 'a',
                position: [10, 30],
                text: 'A',
                style: {
                  fill: {
                    kind: 'linearGradient',
                    angle: 0,
                    stops: [
                      { offset: 0, color: 'red' },
                      { offset: 1, color: 'blue' },
                    ],
                  },
                },
              },
            ],
          },
          {
            type: 'path',
            children: [
              { type: 'step', kind: 'move', to: { id: 'a' } },
              { type: 'step', kind: 'line', to: [80, 30] },
            ],
          },
        ],
      },
      {
        type: 'node',
        id: 'b',
        position: [150, 50],
        style: {
          fill: {
            kind: 'linearGradient',
            angle: 90,
            stops: [
              { offset: 0, color: 'yellow' },
              { offset: 1, color: 'green' },
            ],
          },
        },
      },
      {
        type: 'path',
        children: [
          { type: 'step', kind: 'move', to: { id: 'a' } },
          { type: 'step', kind: 'line', to: { id: 'b' } },
        ],
      },
    ],
  };
  const full = compileTestSnapshot(input, {});
  const weave = new WeaveManager(input, {}, { captureProvenance: true }).mount().compilation;
  expect(weave.result).toEqual(full.result);
});

it('新环境的测量服务生效，空树不携带旧资源或读取记录', () => {
  const input: IRScene = {
    type: 'scene',
    version: 1,
    children: [{ type: 'node', id: 'a', text: 'A', position: [0, 0] }],
  };
  const firstManager = new WeaveManager(input, { measureText: () => ({ width: 10, height: 10 }) });
  const first = firstManager.mount();
  const secondManager = new WeaveManager(input, { measureText: () => ({ width: 100, height: 10 }) });
  const second = secondManager.mount();
  expect(second.compilation.result.scene.layout.width).toBeGreaterThan(first.compilation.result.scene.layout.width);
  expect(secondManager.root.scopeId).not.toBe(firstManager.root.scopeId);
  const emptyManager = new WeaveManager({ ...input, children: [] });
  const empty = emptyManager.mount();
  expect(readWeaveCurrent(emptyManager.root).records.size).toBe(0);
  expect(readWeaveCurrent(emptyManager.root).ids.size).toBe(0);
  expect(readWeaveCurrent(emptyManager.root).scopeIds.size).toBe(1);
  expect(empty.compilation.result.scene.resources).toEqual({ paints: [], clips: [] });
});

it('祖先 Scope 几何引用失败，未来声明不会提前对 Node 可见', () => {
  expect(() =>
    new WeaveManager({
      type: 'scene',
      version: 1,
      children: [
        {
          type: 'scope',
          id: 's',
          children: [{ type: 'coordinate', id: 'a', position: { direction: 'right', of: 's' } }],
        },
      ],
    }).mount(),
  ).toThrow(/ancestor Scope/);
  const input: IRScene = {
    type: 'scene',
    version: 1,
    children: [
      { type: 'node', id: 'a', position: { direction: 'right', of: 'future' } },
      { type: 'node', id: 'future', position: [100, 0] },
    ],
  };
  expect(() => compileTestSnapshot(input)).toThrow(/Cannot resolve position/);
  expect(() => new WeaveManager(input).mount()).toThrow(/Cannot resolve position/);
});

it('自定义 Path 重用相同图元对象时保留各自的发射来源', () => {
  const primitive: ScenePrimitive = { type: 'rect', x: 0, y: 0, width: 10, height: 10 };
  const kind = definePath({
    name: 'shared-output',
    schema: PathSchema.extend({ kind: literal('shared-output') }),
    compile: () => ({
      primitives: [primitive],
      boundsPoints: [
        [0, 0],
        [10, 10],
      ],
    }),
  });
  const input: IRScene = {
    type: 'scene',
    version: 1,
    children: [
      {
        type: 'path',
        kind: 'shared-output',
        id: 'a',
        children: [
          { type: 'step', kind: 'move', to: [0, 0] },
          { type: 'step', kind: 'line', to: [10, 10] },
        ],
      },
      {
        type: 'path',
        kind: 'shared-output',
        id: 'b',
        children: [
          { type: 'step', kind: 'move', to: [0, 0] },
          { type: 'step', kind: 'line', to: [10, 10] },
        ],
      },
    ],
  };
  const prepared = new WeaveManager(input, { paths: [kind] }, { captureProvenance: true }).mount();
  expect(prepared.compilation.result).toEqual(compileTestResult(input, { paths: [kind] }));
  const owners = [...prepared.compilation.provenance!.ownerMap.values()].filter(owner => owner.emissions.length > 0);
  expect(owners).toHaveLength(2);
});

it.each(['empty', 'null-path', 'retained'] as const)('Scope 裁空与动画诊断在两驱动一致：%s', variant => {
  const scope: IRScope = {
    type: 'scope',
    ...(variant === 'retained' ? { id: 'retained' } : {}),
    animations: [{ property: 'viewBox', duration: 100, keyframes: [{ at: 0, value: [0, 0, 10, 10] }] }],
    children: variant === 'null-path' ? [{ type: 'path', kind: 'empty-output' }] : [],
  };
  const input: IRScene = { type: 'scene', version: 1, children: [scope] };
  const options = {
    paths: [
      definePath({
        name: 'empty-output',
        schema: PathSchema.extend({ kind: literal('empty-output') }),
        compile: () => null,
      }),
    ],
  };
  const full = compileTestSnapshot(input, options);
  const weave = new WeaveManager(input, options).mount().compilation;
  expect(weave.result).toEqual(full.result);
  expect(weave.diagnostics).toEqual(full.diagnostics);
  expect(weave.diagnostics).toHaveLength(variant === 'retained' ? 1 : 0);
  expect(weave.result.scene.primitives).toHaveLength(variant === 'retained' ? 1 : 0);
});

it.each(['opacity', 'viewBox'] as const)('Path 可见性变化更新 Scope 动画与诊断：%s', property => {
  const empty: IRPathBase = { type: 'path', kind: 'empty-output' };
  const scope: IRScope = {
    type: 'scope',
    animations:
      property === 'opacity'
        ? [{ property: 'opacity', duration: 100, keyframes: [{ at: 0, value: 0 }] }]
        : [{ property: 'viewBox', duration: 100, keyframes: [{ at: 0, value: [0, 0, 10, 10] }] }],
    children: [empty],
  };
  const source: IRScene = { type: 'scene', version: 1, children: [scope] };
  const options = {
    paths: [
      definePath({
        name: 'empty-output',
        schema: PathSchema.extend({ kind: literal('empty-output') }),
        compile: () => null,
      }),
    ],
  };
  const session = new WeaveManager(source, options);
  session.mount();
  const visible: IRPathBase = {
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: [0, 0] },
      { type: 'step', kind: 'line', to: [10, 0] },
    ],
  };
  for (const path of [visible, empty, visible]) {
    const candidate = session.prepareUpdate({
      operations: [
        { kind: 'update', target: { kind: 'child', scopeId: session.getScopeId([0]), index: 0 }, input: path },
      ],
    });
    expect(candidate.compilation).toEqual(
      compileTestSnapshot({ ...source, children: [{ ...scope, children: [path] }] }, options),
    );
    candidate.commit();
    candidate.finish();
  }
});
