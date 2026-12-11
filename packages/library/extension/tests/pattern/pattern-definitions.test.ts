import type { IRPatternPaint, IRScene, PatternEmitContext, PatternResource } from '@retikz/core';
import { resolveCoreProviderDependencies } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import {
  BuiltinExtensionPatternName,
  bricksPatternDefinition,
  bricksPatternProvider,
  checkerboardPatternDefinition,
  checkerboardPatternProvider,
  chevronPatternDefinition,
  chevronPatternProvider,
  crossesPatternDefinition,
  crossesPatternProvider,
  extensionPatternDefinitions,
  extensionPatternProviders,
  honeycombPatternDefinition,
  honeycombPatternProvider,
  staggeredDotsPatternDefinition,
  staggeredDotsPatternProvider,
  starsPatternDefinition,
  starsPatternProvider,
  trianglesPatternDefinition,
  trianglesPatternProvider,
  wavesPatternDefinition,
  wavesPatternProvider,
} from '../../src/pattern';
import { compileTestResult } from '../helpers/compilation';

const patternScene = (pattern: Omit<IRPatternPaint, 'kind'>): IRScene => ({
  type: 'scene',
  version: 1,
  children: [
    {
      type: 'node',
      position: [0, 0],
      layout: { minimumSize: { width: 80, height: 60 } },
      style: {
        fill: { kind: 'pattern', ...pattern },
      },
    },
  ],
});

const firstPatternResource = (scene: IRScene, patterns = extensionPatternDefinitions): PatternResource => {
  const result = compileTestResult(scene, { patterns });
  const resource = Object.values(result.scene.resources.paints).find(
    (item): item is PatternResource => item.spec.kind === 'pattern',
  );
  if (resource === undefined) throw new Error('Expected compiled pattern paint resource');
  return resource;
};

describe('扩展可选填充图案定义', () => {
  it('未显式注入 pattern 定义时编译失败，通过 provider graph 装配可正常编译', () => {
    expect(() => compileTestResult(patternScene({ shape: 'checkerboard' }))).toThrow(/checkerboard/i);

    const resolved = resolveCoreProviderDependencies({
      contributions: [
        {
          roots: [{ capability: 'pattern', name: BuiltinExtensionPatternName.Checkerboard }],
          providers: extensionPatternProviders,
        },
      ],
    });
    expect(resolved.patterns).toEqual([checkerboardPatternDefinition]);
    const resource = firstPatternResource(patternScene({ shape: 'checkerboard', size: 10 }), resolved.patterns);
    expect(resource.tile.size).toBe(20);
  });

  it('全部 9 个图案可编译为合法 PatternResource 且 tileSize 符合契约', () => {
    const expectedTileSizes: Record<BuiltinExtensionPatternName, number> = {
      checkerboard: 20,
      bricks: 20,
      staggeredDots: 10,
      stars: 10,
      honeycomb: 10,
      waves: 10,
      chevron: 10,
      triangles: 10,
      crosses: 10,
    };

    for (const definition of extensionPatternDefinitions) {
      const resource = firstPatternResource(patternScene({ shape: definition.name, size: 10, color: '#2563eb' }));
      expect(resource.tile.size).toBe(expectedTileSizes[definition.name as BuiltinExtensionPatternName]);
      expect(resource.tile.motif.length).toBeGreaterThan(0);
    }
  });

  it('background 存在时在 motif 底层优先输出 tileSize × tileSize 背景矩形', () => {
    const withoutBg = firstPatternResource(patternScene({ shape: 'bricks', size: 8 }));
    expect(withoutBg.tile.motif[0]?.type).toBe('path');

    const withBg = firstPatternResource(patternScene({ shape: 'bricks', size: 8, background: '#f8fafc' }));
    expect(withBg.tile.motif[0]).toEqual({
      type: 'rect',
      x: 0,
      y: 0,
      width: 16,
      height: 16,
      fill: '#f8fafc',
    });
  });

  it('填充型与线框型图案正确继承样式通道并遵守 round 精度', () => {
    const dots = firstPatternResource(
      patternScene({
        shape: 'staggeredDots',
        size: 12,
        radius: 2.5,
        fill: '#0ea5e9',
        stroke: '#0369a1',
        strokeWidth: 1,
      }),
    );
    expect(dots.tile.motif).toHaveLength(2);
    expect(dots.tile.motif[0]).toMatchObject({
      type: 'ellipse',
      cx: 3,
      cy: 3,
      rx: 2.5,
      ry: 2.5,
      fill: '#0ea5e9',
      stroke: '#0369a1',
      strokeWidth: 1,
    });

    const wave = firstPatternResource(
      patternScene({
        shape: 'waves',
        size: 12,
        stroke: '#dc2626',
        strokeWidth: 1.5,
        dashPattern: [3, 2],
        lineCap: 'round',
      }),
    );
    expect(wave.tile.motif[0]).toMatchObject({
      type: 'path',
      stroke: '#dc2626',
      strokeWidth: 1.5,
      dashPattern: [3, 2],
      lineCap: 'round',
    });

    const ctx: PatternEmitContext = {
      size: 10,
      color: '#000',
      round: value => Math.round(value * 10) / 10,
    };
    const starOutput = starsPatternDefinition.emit(ctx);
    const motif = Array.isArray(starOutput)
      ? starOutput
      : 'motif' in starOutput
        ? [...starOutput.motif]
        : [...starOutput];
    const starPath = motif[0];
    expect(starPath?.type).toBe('path');
    if (starPath?.type === 'path') {
      for (const cmd of starPath.commands) {
        if (cmd.kind === 'move' || cmd.kind === 'line') {
          expect(cmd.to[0]).toBe(Math.round(cmd.to[0] * 10) / 10);
          expect(cmd.to[1]).toBe(Math.round(cmd.to[1] * 10) / 10);
        }
      }
    }
  });

  it('waves 与 chevron 左右边界端点纵坐标对称衔接以保证无缝平铺', () => {
    const wave = firstPatternResource(patternScene({ shape: 'waves', size: 12 }));
    const wavePath = wave.tile.motif[0];
    expect(wavePath.type).toBe('path');
    if (wavePath.type === 'path') {
      const start = wavePath.commands[0];
      const end = wavePath.commands.at(-1);
      expect(start.kind).toBe('move');
      expect(end?.kind).toBe('cubic');
      if (start.kind === 'move' && end?.kind === 'cubic') {
        expect(start.to[0]).toBe(0);
        expect(end.to[0]).toBe(12);
        expect(start.to[1]).toBe(end.to[1]);
      }
    }

    const chevron = firstPatternResource(patternScene({ shape: 'chevron', size: 10 }));
    const chevronPath = chevron.tile.motif[0];
    expect(chevronPath.type).toBe('path');
    if (chevronPath.type === 'path') {
      const start = chevronPath.commands[0];
      const end = chevronPath.commands.at(-1);
      if (start.kind === 'move' && end?.kind === 'line') {
        expect(start.to[0]).toBe(0);
        expect(end.to[0]).toBe(10);
        expect(start.to[1]).toBe(end.to[1]);
      }
    }
  });

  it('bricks 灰缝避开 0 裁剪边，triangles 斜线跨带连续，crosses 响应 radius 臂长', () => {
    const bricks = firstPatternResource(patternScene({ shape: 'bricks', size: 8 }));
    const brickPath = bricks.tile.motif[0];
    expect(brickPath.type).toBe('path');
    if (brickPath.type === 'path') {
      // 水平线不应紧贴 y=0，垂直线不应紧贴 x=0
      for (let i = 0; i < brickPath.commands.length; i += 2) {
        const move = brickPath.commands[i];
        const line = brickPath.commands[i + 1];
        if (move.kind === 'move' && line.kind === 'line') {
          expect(move.to[0] === 0 && line.to[0] === 0).toBe(false);
          expect(move.to[1] === 0 && line.to[1] === 0).toBe(false);
        }
      }
    }

    // 小数尺寸下 checkerboard tileSize 等于取整后 cell * 2，无 0.01 缝隙
    const fractionalChecker = firstPatternResource(patternScene({ shape: 'checkerboard', size: 3.333 }));
    const firstRect = fractionalChecker.tile.motif[0];
    expect(firstRect.type).toBe('rect');
    if (firstRect.type === 'rect') {
      expect(fractionalChecker.tile.size).toBeCloseTo(firstRect.width * 2, 5);
    }

    // triangles 斜线跨越 (q1,0)->(s,q3) 与 (0,q3)->(q1,s) 连续衔接
    const triangles = firstPatternResource(patternScene({ shape: 'triangles', size: 12 }));
    const triPath = triangles.tile.motif[0];
    expect(triPath.type).toBe('path');
    if (triPath.type === 'path') {
      expect(triPath.commands).toContainEqual({ kind: 'move', to: [3, 0] });
      expect(triPath.commands).toContainEqual({ kind: 'line', to: [12, 9] });
      expect(triPath.commands).toContainEqual({ kind: 'move', to: [0, 9] });
      expect(triPath.commands).toContainEqual({ kind: 'line', to: [3, 12] });
    }

    // crosses 响应 radius 控制半臂长
    const crosses = firstPatternResource(patternScene({ shape: 'crosses', size: 10, radius: 3 }));
    const crossPath = crosses.tile.motif[0];
    expect(crossPath.type).toBe('path');
    if (crossPath.type === 'path') {
      expect(crossPath.commands).toEqual([
        { kind: 'move', to: [2, 5] },
        { kind: 'line', to: [8, 5] },
        { kind: 'move', to: [5, 2] },
        { kind: 'line', to: [5, 8] },
      ]);
    }
  });

  it('每个静态 provider 返回精确的 Definition 实例', () => {
    const pairs = [
      [checkerboardPatternProvider, checkerboardPatternDefinition],
      [bricksPatternProvider, bricksPatternDefinition],
      [staggeredDotsPatternProvider, staggeredDotsPatternDefinition],
      [starsPatternProvider, starsPatternDefinition],
      [honeycombPatternProvider, honeycombPatternDefinition],
      [wavesPatternProvider, wavesPatternDefinition],
      [chevronPatternProvider, chevronPatternDefinition],
      [trianglesPatternProvider, trianglesPatternDefinition],
      [crossesPatternProvider, crossesPatternDefinition],
    ] as const;

    for (const [provider, definition] of pairs) {
      expect(provider.key).toEqual({ capability: 'pattern', name: definition.name });
      expect(provider.makeDefinition([])).toBe(definition);
    }
  });
});
