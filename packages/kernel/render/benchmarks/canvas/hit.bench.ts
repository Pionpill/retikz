import { hitTest } from '@retikz/render/canvas-dom';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../../scripts/benchmarks/scenario';
import { compileFrame } from '../_frames';
import { makeSceneInput } from '../_workloads';

for (const count of [100, 1000]) {
  for (const [label, index] of [
    ['顶层', count - 1],
    ['底层', 0],
    ['未命中', -1],
  ] as const) {
    defineBenchmark(
      { id: 'canvas/hit/' + label + '/' + count, dimensions: ['canvas', '专项', label, '命中', String(count)] },
      () => {
        const { scene } = compileFrame(makeSceneInput('矩形', count)).compilation.result;
        const point =
          index < 0 ? { x: -100, y: -100 } : { x: 12 + (index % 50) * 18, y: 12 + Math.floor(index / 50) * 18 };
        return { run: () => hitTest(scene, point), verify: id => expect(id).toBe(index < 0 ? null : 'n' + index) };
      },
    );
  }
}
