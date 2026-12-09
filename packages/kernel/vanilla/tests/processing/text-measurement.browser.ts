import { fallbackMeasurer } from '@retikz/core';
import { describe, expect, it } from 'vitest';

import { compileToScene } from '../../src';
import type { InputScene } from '../../src';

const font = { size: 16, family: 'Arial, "Microsoft YaHei", sans-serif' };
const labels = ['Input', 'Output', '输入', '输出', '输入 Input', '输出 Output'];

describe('16px 单行标签：默认估算与真实 Canvas 的对照', () => {
  it.each(labels)('%s：比较前进量、字形高度及实际节点尺寸', text => {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) throw new Error('此用例需要真实的 Chromium Canvas 2D 上下文');
    context.font = `${font.size}px ${font.family}`;
    const measured = context.measureText(text);
    const inkHeight = measured.actualBoundingBoxAscent + measured.actualBoundingBoxDescent;
    const estimate = fallbackMeasurer(text, font);

    // 这些常用标签的质量门槛，不把某台机器的字体栅格化结果当作跨平台像素快照。
    expect(inkHeight).toBeGreaterThan(0);
    expect(Math.abs(estimate.width - measured.width)).toBeLessThanOrEqual(measured.width / 8);
    expect(Math.abs(estimate.ascent! + estimate.descent! - inkHeight)).toBeLessThanOrEqual(font.size / 4);

    const source: InputScene = {
      type: 'scene',
      children: [{ type: 'node', position: [0, 0], text, style: { font }, layout: { padding: 0 } }],
    };
    const canvasBox = compileToScene(source, { compile: { padding: 0 } }).scene.layout;
    const fallbackBox = compileToScene(source, { compile: { padding: 0, measureText: fallbackMeasurer } }).scene.layout;
    expect(canvasBox.width).toBeCloseTo(measured.width, 1);
    expect(fallbackBox.width).toBeCloseTo(estimate.width, 1);
    expect(canvasBox.height).toBeCloseTo(Math.max(font.size * 1.2, inkHeight), 1);
    expect(fallbackBox.height).toBeCloseTo(estimate.height, 1);
  });
});
