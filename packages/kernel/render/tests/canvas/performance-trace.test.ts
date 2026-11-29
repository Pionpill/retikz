import type { Scene } from '@retikz/core';
import type { PerformanceTraceRecord } from '@retikz/foundation';
import { describe, expect, it } from 'vitest';

import { drawScene, RenderTracePhase, RenderTraceUnit } from '../../src/canvas';
import { createSpyCanvasContext } from './draw-scene/helpers';

const scene: Scene = {
  resources: { paints: [], clips: [] },
  animations: [],
  layout: { x: 0, y: 0, width: 40, height: 20 },
  primitives: [
    {
      type: 'group',
      children: [
        { type: 'rect', x: 0, y: 0, width: 10, height: 10 },
        { type: 'rect', x: 20, y: 0, width: 10, height: 10 },
      ],
    },
  ],
};

describe('drawScene 性能跟踪', () => {
  it('每次完整 Canvas draw 递归统计 Group 与 child occurrence', () => {
    const records: Array<PerformanceTraceRecord> = [];
    const trace = (record: PerformanceTraceRecord) => records.push(record);

    drawScene(createSpyCanvasContext() as unknown as CanvasRenderingContext2D, scene, { trace });

    expect(records).toEqual([
      {
        owner: 'kernel/render/canvas',
        phase: RenderTracePhase.Commit,
        unit: RenderTraceUnit.ScenePrimitive,
        outcome: 'full',
        visited: 3,
        reused: 0,
        changed: 3,
      },
    ]);
  });
});
