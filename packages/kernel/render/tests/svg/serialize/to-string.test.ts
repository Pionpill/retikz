import type { RectPrimitive, Scene, ScenePrimitive } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { renderToSvgString } from '../../../src/svg/serialize/to-string';

const sceneOf = (primitives: Scene['primitives'], resources?: Scene['resources']): Scene => ({
  animations: [],
  primitives,
  layout: { x: 0, y: 0, width: 10, height: 10 },
  resources: resources ?? { paints: [], clips: [] },
});

describe('renderToSvgString —— SvgNode → 字符串', () => {
  it.each([
    [{}, 240, 120],
    [{ width: 480 }, 480, 240],
    [{ height: 60 }, 120, 60],
    [{ width: 400, height: 300 }, 400, 300],
  ])('显示尺寸默认取内容边界，单轴按比例推导：%j', (size, width, height) => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      primitives: [],
      layout: { x: -20, y: -10, width: 240, height: 120 },
    };
    const svg = renderToSvgString(scene, { idPrefix: 'size', ...size });

    expect(svg).toContain(`width="${width}"`);
    expect(svg).toContain(`height="${height}"`);
    expect(svg).toContain('viewBox="-20 -10 240 120"');
  });

  it('正数亚像素内容保持原尺寸，退化轴使用最小宿主尺寸', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      primitives: [],
      layout: { x: 0, y: 0, width: 0.25, height: 0.5 },
    };
    const svg = renderToSvgString(scene, { idPrefix: 'subpixel' });

    expect(svg).toContain('width="0.25"');
    expect(svg).toContain('height="0.5"');

    const empty = renderToSvgString({ ...scene, layout: { ...scene.layout, width: 0 } }, { idPrefix: 'zero' });

    expect(empty).toContain('width="1"');
    expect(empty).toContain('height="0.5"');
  });

  it('rect → 逐字 kebab / SVG 真名属性，无 React camelCase', () => {
    const rect: RectPrimitive = {
      type: 'rect',
      x: 1,
      y: 2,
      width: 10,
      height: 20,
      fill: '#f00',
      strokeWidth: 2,
    };
    const out = renderToSvgString(sceneOf([rect]), { idPrefix: 'd1' });

    expect(out).toContain('stroke-width="2"');
    expect(out).toContain('fill="#f00"');
    expect(out).not.toContain('strokeWidth');

    // 无 children 的元素自闭合
    expect(out).toContain('<rect ');
    expect(out).toContain('/>');
  });

  it('含 var() 的 fill → 拼进 style="fill:var(--brand)"，不进 fill attribute', () => {
    const rect: RectPrimitive = { type: 'rect', x: 0, y: 0, width: 1, height: 1, fill: 'var(--brand)' };
    const out = renderToSvgString(sceneOf([rect]), { idPrefix: 'd1' });

    expect(out).toContain('style="fill:var(--brand)"');
    expect(out).not.toContain('fill="var(--brand)"');
  });

  it('顶层 <svg> 携 viewBox，空场景不含 <defs>', () => {
    const out = renderToSvgString(sceneOf([]), { idPrefix: 'd1' });

    expect(out.startsWith('<svg viewBox="0 0 10 10"')).toBe(true);
    expect(out).not.toContain('<defs');
  });

  it('文本内容里的 XML 特殊字符被转义', () => {
    const text: ScenePrimitive = {
      type: 'text',
      x: 0,
      y: 0,
      lines: [{ text: 'a < b & c' }],
      fontSize: 12,
      align: 'start',
      baseline: 'alphabetic',
      lineHeight: 12,
      measuredWidth: 40,
      measuredHeight: 12,
    };
    const out = renderToSvgString(sceneOf([text]), { idPrefix: 'd1' });

    expect(out).toContain('a &lt; b &amp; c');
    expect(out).not.toContain('a < b & c');
  });
});
