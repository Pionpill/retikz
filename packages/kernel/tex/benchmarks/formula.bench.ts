import type { LoweredTex } from '@retikz/core';
import { beforeAll, expect } from 'vitest';

import { defineBenchmark } from '../../../../scripts/benchmarks/scenario';
import type { MathJaxSvgEngine } from '../src';
import { createLowerTex, createMathJaxEngine } from '../src';
import { lowerMathJaxSvg } from '../src/svg';

let engine: MathJaxSvgEngine;
beforeAll(async () => {
  engine = await createMathJaxEngine();
}, 20_000);

const formulas = [
  { id: 'power', label: '幂', tex: 'x^2', glyphs: 2 },
  { id: 'fraction', label: '分式', tex: String.raw`\frac{a+b}{c-d}`, glyphs: 6 },
  { id: 'series', label: '求和与根式', tex: String.raw`\sum_{i=1}^{n}\frac{x_i^2+1}{\sqrt{1+y_i^2}}`, glyphs: 16 },
];

const style = { fontSize: 16 };
const display = { display: true };

for (const { id, label, tex, glyphs } of formulas) {
  const content = { tex, displayMode: true };
  const identity = (operation: string, title: string) => ({
    id: operation + '/' + id,
    dimensions: [title, label, tex.length + ' 字符'],
  });
  const verify = (result: LoweredTex | null) => {
    expect(result?.width).toBeGreaterThan(0);
    expect(result?.height).toBeGreaterThan(0);
    expect(result?.paths.length).toBeGreaterThanOrEqual(glyphs);
    expect(result?.paths.every(path => path.commands.length > 0)).toBe(true);
  };

  defineBenchmark(identity('convert', 'TeX → SVG'), () => ({
    run: () => engine.convert(tex, display),
    verify: svg => {
      expect(svg).not.toContain('data-mml-node="merror"');
      expect(svg.match(/<path\b/g)?.length).toBeGreaterThanOrEqual(glyphs);
    },
  }));

  defineBenchmark(identity('glyphs', 'SVG → 字形路径'), () => {
    const svg = engine.convert(tex, display);
    return {
      run: () => lowerMathJaxSvg(svg, style.fontSize, tex),
      verify: result => {
        if (!result.ok) throw new Error(result.diagnostic.message);
        verify(result.value);
      },
    };
  });

  // 未命中每次使用空缓存，避免第二轮变成命中；引擎与 lowerer 的创建都不计入单次降解。
  defineBenchmark(identity('miss', '完整降解 · 未命中'), () => {
    let lower: ReturnType<typeof createLowerTex>;
    return {
      beforeEach: () => {
        lower = createLowerTex(engine);
      },
      run: () => lower(content, style),
      verify,
    };
  });

  defineBenchmark(identity('hit', '完整降解 · 命中'), () => {
    const lower = createLowerTex(engine);
    const cached = lower(content, style);
    verify(cached);
    return {
      run: () => lower(content, style),
      verify: result => expect(result).toBe(cached),
    };
  });
}
