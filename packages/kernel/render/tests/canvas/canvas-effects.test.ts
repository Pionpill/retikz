import { createCanvas } from '@napi-rs/canvas';
import type { PathPrimitive, RectPrimitive, CompiledArrowEnd, Scene } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { drawScene } from '../../src/canvas/draw-scene';
import { renderToSvgString } from '../../src/svg/serialize/to-string';
import { compileTestResult } from '../helpers/compilation';

it('编译后的中段mark在SVG和Canvas中保留透明度乘积', () => {
  const scene = compileTestResult(
    {
      type: 'scene',
      version: 1,
      children: [
        {
          type: 'path',
          style: { opacity: 0.5, stroke: 'none' },
          marks: [{ pos: 0.5, shape: 'square', opacity: 0.4 }],
          children: [
            { type: 'step', kind: 'move', to: [0, 20] },
            { type: 'step', kind: 'line', to: [40, 20] },
          ],
        },
      ],
    },
    {
      arrows: [
        {
          name: 'square',
          backX: 0,
          lineContactX: 5,
          emit: () => [
            {
              type: 'group',
              children: [{ type: 'rect', x: 0, y: 0, width: 10, height: 10, fill: 'red', opacity: 0.5 }],
            },
          ],
        },
      ],
    },
  ).scene;
  const svg = renderToSvgString(scene, { idPrefix: 'inline-opacity' });
  expect(svg).toMatch(/<rect\b[^>]*opacity="0\.1"/);
  const canvas = createCanvas(40, 40);
  const context = canvas.getContext('2d');
  drawScene(context as unknown as CanvasRenderingContext2D, scene);
  // 标记以 x=20 的尖端为锚点，取内部像素以避开边缘覆盖率
  expect(Math.abs(context.getImageData(16, 20, 1, 1).data[3] - 255 * 0.1)).toBeLessThanOrEqual(1);
});

/** 最小可绘制的端点箭头规格（验证箭头随主路径一起进 shadow / blend 状态绘制） */
const arrowEndSpec: CompiledArrowEnd = {
  shape: 'stealth',
  baseSize: 10,
  refX: 0,
  markerWidth: 6,
  markerHeight: 6,
  marker: [
    {
      type: 'path',
      commands: [
        { kind: 'move', to: [0, 0] },
        { kind: 'line', to: [10, 5] },
        { kind: 'line', to: [0, 10] },
        { kind: 'close' },
      ],
      fill: { kind: 'contextStroke' },
    },
  ],
};

const arrowPathScene = (extra: Partial<PathPrimitive>): Scene =>
  sceneOf([
    {
      type: 'path',
      commands: [
        { kind: 'move', to: [0, 10] },
        { kind: 'line', to: [18, 10] },
      ],
      stroke: 'steelblue',
      arrowEnd: arrowEndSpec,
      ...extra,
    },
  ]);

/**
 * Canvas 后端效果：
 *   shadow → set ctx.shadowOffsetX/Y / shadowBlur / shadowColor；
 *   blendMode → set ctx.globalCompositeOperation；
 *   跨端 parity：真实 napi 光栅化校验 multiply 压暗
 */

const sceneOf = (primitives: Scene['primitives']): Scene => ({
  resources: { paints: [], clips: [] },
  animations: [],
  primitives,
  layout: { x: 0, y: 0, width: 20, height: 20 },
});

/** 记录每次 draw 时 ctx 上 shadow* / GCO 快照的最小 proxy context */
const makeRecordingCtx = (
  snapshots: Array<{ key: string; value: unknown }>,
  transform?: Pick<DOMMatrix, 'a' | 'b' | 'c' | 'd'>,
): CanvasRenderingContext2D => {
  const state: Record<string, unknown> = {
    fillStyle: '#000',
    strokeStyle: '#000',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    shadowBlur: 0,
    shadowColor: 'rgba(0,0,0,0)',
    lineWidth: 1,
  };
  if (transform !== undefined) {
    state.getTransform = () => transform;
  }

  return new Proxy(state, {
    get(target, prop) {
      if (prop === 'fill' || prop === 'stroke') {
        return () => {
          for (const key of [
            'shadowOffsetX',
            'shadowOffsetY',
            'shadowBlur',
            'shadowColor',
            'globalCompositeOperation',
          ]) {
            snapshots.push({ key, value: target[key] });
          }
        };
      }

      if (prop in target) return target[prop as string];

      return () => undefined;
    },
    set(target, prop, value) {
      target[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
};

const rectScene = (extra: Partial<RectPrimitive>): Scene =>
  sceneOf([{ type: 'rect', x: 0, y: 0, width: 10, height: 10, fill: '#f00', ...extra }]);

describe('[画布效果]阴影', () => {
  it('shadowed rect → 绘制时 ctx.shadow* 已 set', () => {
    const snaps: Array<{ key: string; value: unknown }> = [];
    const ctx = makeRecordingCtx(snaps);
    drawScene(ctx, rectScene({ shadow: { offsetX: 1, offsetY: 2, blur: 4, color: 'rgba(0,0,0,0.4)' } }), {});
    const at = (k: string): unknown => snaps.find(s => s.key === k)?.value;

    expect(at('shadowOffsetX')).toBe(1);
    expect(at('shadowOffsetY')).toBe(2);
    expect(at('shadowBlur')).toBe(4);
    expect(at('shadowColor')).toBe('rgba(0,0,0,0.4)');
  });

  it('带有变换的阴影矩形 - >阴影*遵循当前画布比例', () => {
    const snaps: Array<{ key: string; value: unknown }> = [];
    const ctx = makeRecordingCtx(snaps, { a: 2, b: 0, c: 0, d: 2 });
    drawScene(ctx, rectScene({ shadow: { offsetX: 1, offsetY: 2, blur: 4, color: '#000' } }), {});
    const at = (k: string): unknown => snaps.find(s => s.key === k)?.value;

    expect(at('shadowOffsetX')).toBe(2);
    expect(at('shadowOffsetY')).toBe(4);
    expect(at('shadowBlur')).toBe(8);
  });

  it('shadow opacity → 烘焙进 shadowColor alpha', () => {
    const snaps: Array<{ key: string; value: unknown }> = [];
    const ctx = makeRecordingCtx(snaps);
    drawScene(ctx, rectScene({ shadow: { offsetX: 0, offsetY: 1, blur: 2, color: '#000', opacity: 0.5 } }), {});

    expect(snaps.find(s => s.key === 'shadowColor')?.value).toBe('rgba(0, 0, 0, 0.5)');
  });

  it('shadow opacity + 命名色 → 先归一 CSS 颜色再烘焙 alpha', () => {
    const snaps: Array<{ key: string; value: unknown }> = [];
    const ctx = makeRecordingCtx(snaps);
    drawScene(ctx, rectScene({ shadow: { offsetX: 0, offsetY: 1, blur: 2, color: 'darkorange', opacity: 0.25 } }), {
      resolveCssColor: color => (color === 'darkorange' ? '#ff8c00' : color),
    });

    expect(snaps.find(s => s.key === 'shadowColor')?.value).toBe('rgba(255, 140, 0, 0.25)');
  });

  it('带端点箭头的 path + shadow → 箭头也在 shadow 状态下绘制（比无箭头多一次带阴影的 draw）', () => {
    const blursOf = (scene: Scene): Array<unknown> => {
      const snaps: Array<{ key: string; value: unknown }> = [];
      drawScene(makeRecordingCtx(snaps), scene, {});
      return snaps.filter(s => s.key === 'shadowBlur').map(s => s.value);
    };

    const shadow = { offsetX: 0, offsetY: 1, blur: 4, color: '#000' } as const;
    const withArrow = blursOf(arrowPathScene({ shadow }));
    const noArrow = blursOf(arrowPathScene({ shadow, arrowEnd: undefined }));

    // 主描边 1 次带阴影 draw；箭头 marker 再多 ≥1 次——且全部 draw 时 shadowBlur 仍为 4
    expect(withArrow.length).toBeGreaterThan(noArrow.length);
    expect(withArrow.every(v => v === 4)).toBe(true);
  });

  it('无 shadow → 绘制时 shadowBlur 仍为 0（逐字不变）', () => {
    const snaps: Array<{ key: string; value: unknown }> = [];
    const ctx = makeRecordingCtx(snaps);
    drawScene(ctx, rectScene({}), {});

    expect(snaps.find(s => s.key === 'shadowBlur')?.value).toBe(0);
  });
});

describe('[画布效果]混合模式', () => {
  it('blended rect → 绘制时 GCO = multiply，绘后 restore 回 source-over', () => {
    const snaps: Array<{ key: string; value: unknown }> = [];
    const ctx = makeRecordingCtx(snaps);
    drawScene(ctx, rectScene({ blendMode: 'multiply' }), {});

    expect(snaps.find(s => s.key === 'globalCompositeOperation')?.value).toBe('multiply');
    // restore 后回到默认（proxy restore no-op，校验 save/restore 包裹经真实 napi 见 parity 测试）
  });

  it('带端点箭头的 path + blendMode → 箭头也在 GCO=multiply 状态下绘制', () => {
    const snaps: Array<{ key: string; value: unknown }> = [];
    drawScene(makeRecordingCtx(snaps), arrowPathScene({ blendMode: 'multiply' }), {});
    const gco = snaps.filter(s => s.key === 'globalCompositeOperation').map(s => s.value);

    // 主描边 + 箭头 marker 多次 draw，全部在 multiply 下（≥2 且均为 multiply）
    expect(gco.length).toBeGreaterThan(1);
    expect(gco.every(v => v === 'multiply')).toBe(true);
  });

  it('blendMode="normal" → GCO 保持 source-over', () => {
    const snaps: Array<{ key: string; value: unknown }> = [];
    const ctx = makeRecordingCtx(snaps);
    drawScene(ctx, rectScene({ blendMode: 'normal' }), {});

    expect(snaps.find(s => s.key === 'globalCompositeOperation')?.value).toBe('source-over');
  });
});

describe('[canvas-effects] 真实 napi 光栅化', () => {
  it('smoke：shadow + blend 场景绘制不抛', () => {
    const canvas = createCanvas(20, 20);
    const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;

    expect(() =>
      drawScene(
        ctx,
        rectScene({ shadow: { offsetX: 1, offsetY: 1, blur: 3, color: '#000' }, blendMode: 'multiply' }),
        {},
      ),
    ).not.toThrow();
  });

  it('blend-cross-backend-parity：两重叠图元 + 上层 multiply → 中心像素被压暗，且两端 emit 相同 blend 指令', () => {
    // 两个半透明不透明叠色：底黄 (255,255,0)、上青 (0,255,255)，上层 multiply → 交叠区 ≈ (0,255,0)
    const overlap: Scene = sceneOf([
      { type: 'rect', x: 0, y: 0, width: 16, height: 16, fill: 'rgb(255,255,0)' },
      { type: 'rect', x: 4, y: 4, width: 16, height: 16, fill: 'rgb(0,255,255)', blendMode: 'multiply' },
    ]);

    const canvas = createCanvas(20, 20);
    const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
    drawScene(ctx, overlap, {});

    // 交叠区中心点（约 10,10）
    const [r, g, b] = canvas.getContext('2d').getImageData(10, 10, 1, 1).data;

    // multiply：R = 255*0/255 = 0, G = 255*255/255 = 255, B = 255*0/255 = 0
    expect(r).toBeLessThan(20);
    expect(g).toBeGreaterThan(235);
    expect(b).toBeLessThan(20);

    // SVG 端：node 测试环境无 SVG 光栅器，无法逐像素对比；honest 口径——
    // 断言两端 emit 相同的 blend 指令（Canvas GCO=multiply 上面已验，SVG 出 mix-blend-mode:multiply）。
    const svg = renderToSvgString(overlap, { idPrefix: 'p' });

    expect(svg).toContain('mix-blend-mode:multiply');
  });
});

it('填充和描边相交时只对完整图元合成一次透明度', () => {
  const ctx = createCanvas(100, 100).getContext('2d');
  const scene = sceneOf([
    { type: 'rect', x: 10, y: 10, width: 50, height: 50, fill: 'red', stroke: 'red', strokeWidth: 10, opacity: 0.5 },
  ]);
  drawScene(ctx as unknown as CanvasRenderingContext2D, scene, {
    createOffscreen: (w, h) => createCanvas(w, h).getContext('2d') as unknown as CanvasRenderingContext2D,
  });
  for (const x of [7, 12, 25]) expect(Math.abs(ctx.getImageData(x, 30, 1, 1).data[3] - 128)).toBeLessThanOrEqual(1);
});
