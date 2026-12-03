// @vitest-environment jsdom
import type { ScenePrimitive } from '@retikz/core';
import { describe, expect, it, vi } from 'vitest';

import { compileToScene } from '../../src';

const findTextPrimitive = (
  primitives: ReadonlyArray<ScenePrimitive>,
): Extract<ScenePrimitive, { type: 'text' }> | undefined => {
  for (const primitive of primitives) {
    if (primitive.type === 'text') return primitive;
    if (primitive.type === 'group') {
      const nested = findTextPrimitive(primitive.children);
      if (nested !== undefined) return nested;
    }
  }
  return undefined;
};

describe('默认文字测量器在浏览器端的字体与指标适配', () => {
  it('继承页面默认 font-family 作为测量兜底', () => {
    const body = document.body;
    const previousFontFamily = body.style.fontFamily;
    body.style.fontFamily = 'Inter, sans-serif';

    const measureText = vi.fn(
      () =>
        ({
          width: 12,
          actualBoundingBoxAscent: 8,
          actualBoundingBoxDescent: 2,
        }) as TextMetrics,
    );
    const context = {
      font: '',
      measureText,
    };
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((contextId: string) =>
        contextId === '2d' ? (context as unknown as CanvasRenderingContext2D) : null,
      );

    try {
      compileToScene({
        type: 'scene',
        children: [{ type: 'node', position: [0, 0], text: [{ segments: [{ text: 'abc' }], font: { size: 14 } }] }],
      });

      expect(context.font).toBe('normal normal 14px Inter, sans-serif');
    } finally {
      body.style.fontFamily = previousFontFamily;
      getContextSpy.mockRestore();
    }
  });

  it('显式 font.family 仍然优先于页面默认字体族', () => {
    const measureText = vi.fn(
      () =>
        ({
          width: 12,
          actualBoundingBoxAscent: 8,
          actualBoundingBoxDescent: 2,
        }) as TextMetrics,
    );
    const context = {
      font: '',
      measureText,
    };
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((contextId: string) =>
        contextId === '2d' ? (context as unknown as CanvasRenderingContext2D) : null,
      );

    try {
      compileToScene({
        type: 'scene',
        children: [
          {
            type: 'node',
            position: [0, 0],
            text: [{ segments: [{ text: 'abc' }], font: { size: 14, family: 'monospace' } }],
          },
        ],
      });

      expect(context.font).toBe('normal normal 14px monospace');
    } finally {
      getContextSpy.mockRestore();
    }
  });

  it('把 Canvas 返回的负 descent 规范为非负文本度量', () => {
    const context = {
      font: '',
      measureText: () =>
        ({
          width: 16,
          actualBoundingBoxAscent: 7,
          actualBoundingBoxDescent: -5,
        }) as TextMetrics,
    };
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((contextId: string) =>
        contextId === '2d' ? (context as unknown as CanvasRenderingContext2D) : null,
      );

    try {
      const { scene } = compileToScene(
        {
          type: 'scene',
          children: [
            {
              type: 'node',
              position: [0, 0],
              shape: 'rectangle',
              style: { fill: '#000', stroke: 'none' },
              layout: { padding: 0, minWidth: 0, minHeight: 0 },
              text: [{ segments: [{ text: '一' }], font: { size: 16 } }],
            },
          ],
        },
        { compile: { padding: 0 } },
      );

      expect(findTextPrimitive(scene.primitives)?.y).toBe(3.5);
    } finally {
      getContextSpy.mockRestore();
    }
  });

  it('把 Canvas 返回的负 ascent 规范为非负文本度量', () => {
    const context = {
      font: '',
      measureText: () =>
        ({
          width: 16,
          actualBoundingBoxAscent: -4,
          actualBoundingBoxDescent: 3,
        }) as TextMetrics,
    };
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((contextId: string) =>
        contextId === '2d' ? (context as unknown as CanvasRenderingContext2D) : null,
      );

    try {
      const { scene } = compileToScene(
        {
          type: 'scene',
          children: [
            {
              type: 'node',
              position: [0, 0],
              shape: 'rectangle',
              style: { fill: '#000', stroke: 'none' },
              layout: { padding: 0, minWidth: 0, minHeight: 0 },
              text: [{ segments: [{ text: '_' }], font: { size: 16 } }],
            },
          ],
        },
        { compile: { padding: 0 } },
      );

      expect(findTextPrimitive(scene.primitives)?.y).toBe(-1.5);
    } finally {
      getContextSpy.mockRestore();
    }
  });
});
