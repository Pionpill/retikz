import type { ClipResource, Scene } from '@retikz/core';
import { SceneReconciler } from '@retikz/reconciler';
import { describe, expect, it } from 'vitest';

import { drawScene } from '../../../src/canvas';
import { renderToSvgString } from '../../../src/svg';
import { createSpyCanvasContext } from './helpers';

describe('drawScene clip 裁剪', () => {
  it('旋转的末端对齐正文在 SVG 与 Canvas 中共享局部四边裁区', () => {
    const reconciler = new SceneReconciler({ measureText: text => ({ width: text.length * 5, height: 10 }) });
    try {
      const { scene } = reconciler.mount({
        type: 'scene',
        version: 1,
        children: [
          {
            type: 'node',
            text: 'ABCD\nZ',
            rotate: 30,
            layout: {
              maxTextWidth: 13,
              lineHeight: 20,
              textWrap: 'nowrap',
              textAlign: 'end',
              textOverflow: { mode: 'clip' },
            },
          },
        ],
      }).compilation.result;
      const commands = scene.resources.clips[0].path.commands;
      expect(commands.map(command => command.kind)).toEqual(['move', 'line', 'line', 'line', 'close']);
      const corners = commands.flatMap(command => ('to' in command ? [command.to] : []));
      const [x, y] = corners[0];
      expect(corners).toEqual([
        [x, y],
        [x + 13, y],
        [x + 13, y + 20],
        [x, y + 20],
      ]);
      const svg = renderToSvgString(scene, { idPrefix: 'text' });
      expect(svg).toMatch(/rotate\(30[^]*clip-path="url\(#[^"]+\)"[^]*ABCD/);
      const context = createSpyCanvasContext();
      drawScene(context as unknown as CanvasRenderingContext2D, scene);
      const calls = context.calls;
      const clip = calls.findIndex(call => call.name === 'clip');
      expect(calls.slice(clip - 5, clip).map(call => call.name)).toEqual([
        'moveTo',
        'lineTo',
        'lineTo',
        'lineTo',
        'closePath',
      ]);
      expect(calls.slice(clip - 5, clip - 1).map(call => call.args)).toEqual(corners);
      expect(calls.slice(0, clip).some(call => call.name === 'rotate')).toBe(true);
      expect(
        calls
          .slice(clip + 1)
          .filter(call => call.name === 'fillText')
          .map(call => call.args[0]),
      ).toEqual(['ABCD', 'Z']);
    } finally {
      reconciler.dispose();
    }
  });
  it('canonical path：group.clipRef 指向裁剪资源 → 重放路径并 ctx.clip()，子图元随后绘制', () => {
    const context = createSpyCanvasContext();
    const warnings: Array<string> = [];
    const s: Scene = {
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      resources: {
        paints: [],
        clips: [
          {
            kind: 'clip',
            id: 'clip-1',
            path: {
              commands: [
                { kind: 'move', to: [0, 0] },
                { kind: 'line', to: [50, 0] },
                { kind: 'line', to: [50, 50] },
                { kind: 'line', to: [0, 50] },
                { kind: 'close' },
              ],
              fillRule: 'nonzero',
            },
          },
        ],
      },
      primitives: [
        {
          type: 'group',
          clipRef: 'clip-1',
          children: [{ type: 'ellipse', cx: 25, cy: 25, rx: 40, ry: 40, fill: '#f00' }],
        },
      ],
    };

    drawScene(context as unknown as CanvasRenderingContext2D, s, {
      warnUnsupported: w => warnings.push(w.feature),
    });

    expect(context.calls.some(c => c.name === 'clip')).toBe(true);
    expect(context.calls.find(c => c.name === 'moveTo')?.args).toEqual([0, 0]);
    expect(context.calls.filter(c => c.name === 'lineTo')).toHaveLength(3);

    // 子 ellipse 仍绘制
    expect(context.calls.some(c => c.name === 'ellipse')).toBe(true);
    expect(warnings).not.toContain('clip');
  });

  it('clip-after-transform：裁剪在 group transform 之后应用（与子图元同帧）', () => {
    const context = createSpyCanvasContext();
    const s: Scene = {
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      resources: {
        paints: [],
        clips: [
          {
            kind: 'clip',
            id: 'c',
            path: {
              commands: [
                { kind: 'move', to: [10, 0] },
                { kind: 'arc', center: [0, 0], radius: 10, startAngle: 0, endAngle: 360 },
                { kind: 'close' },
              ],
              fillRule: 'nonzero',
            },
          },
        ],
      },
      primitives: [
        {
          type: 'group',
          transforms: [{ kind: 'translate', x: 10, y: 20 }],
          clipRef: 'c',
          children: [{ type: 'rect', x: 0, y: 0, width: 5, height: 5, fill: '#000' }],
        },
      ],
    };

    drawScene(context as unknown as CanvasRenderingContext2D, s);

    const names = context.calls.map(c => c.name);
    const translateIdx = names.indexOf('translate');
    const clipIdx = names.indexOf('clip');

    expect(translateIdx).toBeGreaterThanOrEqual(0);
    expect(clipIdx).toBeGreaterThan(translateIdx);

    // circle 裁剪用 arc
    expect(context.calls.some(c => c.name === 'arc')).toBe(true);
  });

  it('clip-polygon：polygon 裁剪用 moveTo/lineTo/closePath 构建', () => {
    const context = createSpyCanvasContext();
    const s: Scene = {
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      resources: {
        paints: [],
        clips: [
          {
            kind: 'clip',
            id: 'poly',
            path: {
              commands: [
                { kind: 'move', to: [0, 0] },
                { kind: 'line', to: [50, 0] },
                { kind: 'line', to: [25, 50] },
                { kind: 'close' },
              ],
              fillRule: 'nonzero',
            },
          },
        ],
      },
      primitives: [{ type: 'group', clipRef: 'poly', children: [{ type: 'rect', x: 0, y: 0, width: 10, height: 10 }] }],
    };

    drawScene(context as unknown as CanvasRenderingContext2D, s);

    expect(context.calls.some(c => c.name === 'clip')).toBe(true);
    expect(context.calls.filter(c => c.name === 'lineTo').length).toBeGreaterThanOrEqual(2);
  });

  it('在绘制任何基元之前缺少裁剪失败', () => {
    const context = createSpyCanvasContext();
    const s: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [{ type: 'group', clipRef: 'nope', children: [{ type: 'rect', x: 0, y: 0, width: 10, height: 10 }] }],
    };
    expect(() => drawScene(context as unknown as CanvasRenderingContext2D, s)).toThrow(/expected clip resource 'nope'/);
    expect(context.calls.some(c => c.name === 'rect')).toBe(false);
  });

  it('同一可变 Scene 修改资源后重新检查，失败时不绘制新图元', () => {
    const clips: Array<ClipResource> = [{ kind: 'clip', id: 'window', path: { fillRule: 'nonzero', commands: [] } }];
    const scene: Scene = {
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      resources: { paints: [], clips },
      primitives: [
        { type: 'group', clipRef: 'window', children: [{ type: 'rect', x: 0, y: 0, width: 10, height: 10 }] },
      ],
    };
    const firstContext = createSpyCanvasContext();
    drawScene(firstContext as unknown as CanvasRenderingContext2D, scene);
    clips.splice(0);
    const secondContext = createSpyCanvasContext();
    expect(() => drawScene(secondContext as unknown as CanvasRenderingContext2D, scene)).toThrow(
      /expected clip resource 'window'/,
    );
    expect(secondContext.calls.some(call => call.name === 'rect')).toBe(false);
  });
});
