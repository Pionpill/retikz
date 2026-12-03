import type { CompileWarning } from '@retikz/core';
import { pathClipDefinition } from '@retikz/extension';
import { flexLayoutDefinition } from '@retikz/layout';
import { expect, it } from 'vitest';

import { block, blockContent, blockSection } from '../../src/block';
import { surfaceDefinition } from '../../src/presentation';
import { compileTestResult } from '../helpers/compilation';
import { sceneCellBounds } from '../helpers/scene-geometry';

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
      composites: [surfaceDefinition, flexLayoutDefinition],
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
      composites: [surfaceDefinition, flexLayoutDefinition],
      clips: [pathClipDefinition],
      onWarn: warning => warnings.push(warning),
    },
  );
  expect(warnings.map(w => w.code)).toEqual(['UNRESOLVED_NODE_REFERENCE', 'UNRESOLVED_NODE_REFERENCE']);
});
