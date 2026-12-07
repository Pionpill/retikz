import type { ClipLowerContext, IRPosition } from '@retikz/core';
import {
  diamondArrowDefinition,
  growUp,
  circleClipDefinition,
  polygonClipDefinition,
  compoundClipDefinition,
  starShapeDefinition,
} from '@retikz/extension';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../scripts/benchmarks/scenario';

const identity = (value: number) => value;
const clipContext: ClipLowerContext = {
  round: identity,
  lower: clip => circleClipDefinition.lower(clip, clipContext),
};

for (const count of [6, 256]) {
  defineBenchmark({ id: 'clip/polygon/' + count, dimensions: ['裁剪', '多边形', count + ' 顶点'] }, () => {
    const points = Array.from({ length: count }, (_, i): IRPosition => {
      const angle = (i * 2 * Math.PI) / count;
      return [20 * Math.cos(angle), 20 * Math.sin(angle)];
    });
    const clip = { kind: 'polygon', params: { points } };
    return {
      run: () => polygonClipDefinition.lower(clip, clipContext),
      verify: result => {
        expect(result.commands).toEqual([
          ...points.map((to, i) => ({ kind: i === 0 ? 'move' : 'line', to })),
          { kind: 'close' },
        ]);
      },
    };
  });
}

for (const count of [2, 16]) {
  defineBenchmark({ id: 'clip/compound/' + count, dimensions: ['裁剪', '复合圆孔', count + ' 子项'] }, () => {
    const children = Array.from({ length: count }, (_, i) => ({ kind: 'circle', params: { cx: i * 4, cy: 0, r: 1 } }));
    const clip = { kind: 'compound', params: { children, fillRule: 'evenodd' } };
    return {
      run: () => compoundClipDefinition.lower(clip, clipContext),
      verify: result => {
        expect(result.fillRule).toBe('evenodd');
        expect(result.commands).toHaveLength(3 * count);
        expect(result.commands.at(-3)).toEqual({ kind: 'move', to: [(count - 1) * 4 + 1, 0] });
      },
    };
  });
}

for (const points of [5, 1024]) {
  defineBenchmark(
    { id: 'shape/star/' + points, dimensions: ['节点形状', '尖角星', points + ' 尖'] },
    () => {
      const rect = { x: 0, y: 0, width: 100, height: 100 };
      const params = { points, innerRadius: 22, outerRadius: 50 };
      const style = {};
      return {
        run: () => [...starShapeDefinition.emit(rect, style, identity, params)],
        verify: result => {
          expect(result).toHaveLength(1);
          const path = result[0];
          expect(path.type).toBe('path');
          if (path.type === 'path') {
            expect(path.commands.filter(cmd => cmd.kind === 'line').length).toBeGreaterThanOrEqual(points * 2 - 1);
            expect(path.commands.at(-1)?.kind).toBe('close');
          }
        },
      };
    },
    points === 1024,
  );
}

defineBenchmark({ id: 'arrow/diamond', dimensions: ['箭头', '实心菱形', '4 顶点'] }, () => {
  const context = { params: {}, stroke: 'black', fill: 'black', strokeWidth: 1, round: identity };
  return {
    run: () => [...diamondArrowDefinition.emit(context)],
    verify: result =>
      expect(result).toMatchObject([
        {
          type: 'path',
          commands: [
            { kind: 'move', to: [0, 5] },
            { kind: 'line', to: [5, 0] },
            { kind: 'line', to: [10, 5] },
            { kind: 'line', to: [5, 10] },
            { kind: 'close' },
          ],
        },
      ]),
  };
});

defineBenchmark({ id: 'animation/grow-up', dimensions: ['动画', '从基线长出', '2 关键帧'] }, () => ({
  run: () => growUp(),
  verify: result =>
    expect(result).toMatchObject({
      origin: 'bottom',
      keyframes: [
        { at: 0, value: 0 },
        { at: 1, value: 1 },
      ],
    }),
}));
