import type { CompileWarning, IRScene, IRPath } from '@retikz/core';
import { pathClipDefinition } from '@retikz/extension';
import { flexLayoutDefinition, gridLayoutDefinition } from '@retikz/layout';
import { SceneReconciler, ReconcilerMode } from '@retikz/reconciler';
import { expect, it } from 'vitest';

import { blockField, blockFieldShape, blockDefinitions, block, blockContent, blockSection } from '../../src/block';
import { surfaceDefinition } from '../../src/presentation';
import { compileTestResult } from '../helpers/compilation';
import { sceneCellBounds, sceneNodeBounds } from '../helpers/scene-geometry';

it.each([false, true])('重排分区 %s：外部路径通过显式 id 连接 Section，不需要独立端口', reversed => {
  const warnings: Array<CompileWarning> = [];
  const section = blockSection({
    id: 'b',
    padding: 4,
    background: { fill: 'white' },
    border: { stroke: 'black' },
    children: [{ type: 'node', text: 'Section' }],
  });
  const siblings = [section, blockSection({ children: [{ type: 'node', text: 'Other' }] })];
  const { scene } = compileTestResult(
    {
      type: 'scene',
      version: 1,
      children: [
        block({
          id: 'a',
          children: [
            blockContent({
              children: reversed ? siblings.reverse() : siblings,
            }),
          ],
        }),
        {
          type: 'path',
          children: [
            { type: 'step', kind: 'move', to: [100, 0] },
            { type: 'step', kind: 'line', to: { id: 'b', anchor: 'right' } },
          ],
        },
      ],
    },
    {
      composites: [...blockDefinitions, surfaceDefinition, flexLayoutDefinition],
      shapes: [blockFieldShape],
      clips: [pathClipDefinition],
      onWarn: warning => warnings.push(warning),
    },
  );
  const [bounds] = sceneCellBounds(scene);
  expect(bounds).toBeDefined();
  const line = scene.primitives.at(-1);
  expect(line).toMatchObject({
    type: 'path',
    commands: expect.arrayContaining([
      expect.objectContaining({
        kind: 'line',
        to: [expect.closeTo(bounds.x + bounds.width), expect.closeTo(bounds.y + bounds.height / 2)],
      }),
    ]),
  });
  expect(warnings).toEqual([]);
});

it('显式区名仍受现有命名空间隔离，不解析点分路径', () => {
  const warnings: Array<CompileWarning> = [];
  compileTestResult(
    {
      type: 'scene',
      version: 1,
      children: [
        block({
          id: 'card',
          localNamespace: true,
          children: [blockSection({ id: 'private', title: 'Hidden target' })],
        }),
        ...['private', 'card.private'].map(id => ({
          type: 'path' as const,
          children: [
            { type: 'step' as const, kind: 'move' as const, to: [0, 0] as [number, number] },
            { type: 'step' as const, kind: 'line' as const, to: { id } },
          ],
        })),
      ],
    },
    {
      composites: [...blockDefinitions, surfaceDefinition, flexLayoutDefinition],
      shapes: [blockFieldShape],
      clips: [pathClipDefinition],
      onWarn: warning => warnings.push(warning),
    },
  );
  expect(warnings.map(w => w.code)).toEqual(['UNRESOLVED_NODE_REFERENCE', 'UNRESOLVED_NODE_REFERENCE']);
});

it.each([true, false])('in/out 计入直属 Section 左右 padding 并对准实际首行中点（有标签：%s）', labeled => {
  const field = blockField({
    id: 'field',
    padding: 9,
    size: { x: { kind: 'fixed', value: 280 } },
    ...(labeled
      ? { label: { id: 'name', text: 'payload', style: { font: { size: 12 } }, layout: { lineHeight: 22 } } }
      : {}),
    value: {
      id: 'body',
      text: ['JSON body', 'request'],
      style: { font: { size: 20 } },
      layout: { lineHeight: 34, textWrap: 'wrap' },
    },
  });
  const warnings: Array<CompileWarning> = [];
  const targets = ['in', 'out', 'left', 'right'];
  const paths = targets.map((anchor): IRPath => ({
    type: 'path',
    children: [
      { type: 'step', kind: 'move', to: [-100, -100] },
      { type: 'step', kind: 'line', to: { id: 'field', anchor } },
    ],
  }));
  const { scene } = compileTestResult(
    {
      type: 'scene',
      version: 1,
      children: [
        {
          type: 'scope',
          transforms: [
            { kind: 'translate', x: 12, y: 25 },
            { kind: 'scale', x: 2, y: 2 },
          ],
          children: [blockSection({ padding: { left: 7, right: 13 }, children: [field] })],
        },
        ...paths,
      ],
    },
    {
      composites: [...blockDefinitions, surfaceDefinition, gridLayoutDefinition, flexLayoutDefinition],
      shapes: [blockFieldShape],
      clips: [pathClipDefinition],
      padding: 0,
      onWarn: w => warnings.push(w),
    },
  );
  expect(warnings).toEqual([]);
  const body = sceneNodeBounds(scene, 'body');
  const label = labeled ? sceneNodeBounds(scene, 'name') : body;
  const lines = scene.primitives.slice(-4).map(p => {
    if (p.type !== 'path') throw new Error('Expected path');
    const end = p.commands.at(-1);
    if (end?.kind !== 'line') throw new Error('Expected line');
    return end.to;
  });
  const [left, right] = [lines[2][0], lines[3][0]];
  expect(right - left).toBeCloseTo(560);
  expect(lines[0]).toEqual([left - 14, expect.closeTo(label.y + (labeled ? 22 : 34))]);
  expect(lines[1]).toEqual([right + 26, expect.closeTo(body.y + 34)]);
  expect(lines[1][1]).toBeLessThan(lines[3][1]);
});

it('同一作者行内的大号片段换行后不改变首行锚点', () => {
  const { scene } = compileTestResult(
    {
      type: 'scene',
      version: 1,
      children: [
        blockField({
          id: 'field',
          value: {
            id: 'body',
            text: [{ segments: [{ text: 'foo ' }, { text: 'BIG', font: { size: 30 } }] }],
            layout: { maxTextWidth: 44, lineHeight: 20 },
          },
        }),
        {
          type: 'path',
          children: [
            { type: 'step', kind: 'move', to: [-50, 0] },
            { type: 'step', kind: 'line', to: { id: 'field', anchor: 'in' } },
          ],
        },
      ],
    },
    {
      composites: [...blockDefinitions, surfaceDefinition, flexLayoutDefinition, gridLayoutDefinition],
      shapes: [blockFieldShape],
    },
  );
  const bounds = sceneNodeBounds(scene, 'body');
  const path = scene.primitives.at(-1);
  expect(bounds.height).toBeGreaterThan(40);
  expect(path).toMatchObject({
    commands: expect.arrayContaining([{ kind: 'line', to: [expect.any(Number), expect.closeTo(bounds.y + 10)] }]),
  });
});

it('直属字段隔离文字 id 时，旋转文字的进出点仍能从外部引用', () => {
  const { scene } = compileTestResult(
    {
      type: 'scene',
      version: 1,
      children: [
        blockField({ id: 'field', localNamespace: true, value: { id: 'body', text: ['a', 'b'], rotate: 90 } }),
        {
          type: 'path',
          children: [
            { type: 'step', kind: 'move', to: { id: 'field', anchor: 'in' } },
            { type: 'step', kind: 'line', to: { id: 'field', anchor: 'out' } },
          ],
        },
      ],
    },
    {
      composites: [...blockDefinitions, surfaceDefinition, flexLayoutDefinition, gridLayoutDefinition],
      shapes: [blockFieldShape],
    },
  );
  const bounds = sceneNodeBounds(scene, 'body');
  const y = expect.closeTo(bounds.y + bounds.height / 2);
  expect(scene.primitives.at(-1)).toMatchObject({
    commands: [
      { kind: 'move', to: [expect.any(Number), y] },
      { kind: 'line', to: [expect.any(Number), y] },
    ],
  });
});

it('字段外框不变但首行移动时，增量路径与独立全量编译一致', () => {
  const options = {
    composites: [...blockDefinitions, surfaceDefinition, flexLayoutDefinition, gridLayoutDefinition],
    shapes: [blockFieldShape],
    clips: [pathClipDefinition],
    padding: 0,
  };
  const session = new SceneReconciler(options, { mode: ReconcilerMode.Incremental });
  const field = (lineHeight: number) =>
    blockField({
      id: 'field',
      size: { x: { kind: 'fixed', value: 180 }, y: { kind: 'fixed', value: 90 } },
      label: 'L',
      value: { text: 'A B C D E', layout: { lineHeight, maxTextWidth: 25 } },
    });
  const source = (height: number): IRScene => ({
    type: 'scene',
    version: 1,
    children: [
      { type: 'scope', children: [field(height)] },
      {
        type: 'path',
        children: [
          { type: 'step', kind: 'move', to: [250, 0] },
          { type: 'step', kind: 'line', to: { id: 'field', anchor: 'out' } },
        ],
      },
    ],
  });
  try {
    const before = session.mount(source(20)).compilation.result.scene.primitives.at(-1);
    session.update({
      patched: [
        { kind: 'update', target: { kind: 'child', scopeId: session.getScopeId([0]), index: 0 }, input: field(28) },
      ],
    });
    const after = session.read().compilation.result.scene;
    expect(after.primitives.at(-1)).not.toEqual(before);
    expect(after).toEqual(compileTestResult(source(28), options).scene);
  } finally {
    session.dispose();
  }
});
