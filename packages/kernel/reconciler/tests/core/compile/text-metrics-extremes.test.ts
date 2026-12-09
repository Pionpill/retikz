import { describe, expect, it } from 'vitest';

import { fallbackMeasurer } from '../../../../core/src/compile/text';

describe('fallbackMeasurer 边界', () => {
  it('size=0 → 返回 (0, 0)（与 text="" 退化一致）', () => {
    expect(fallbackMeasurer('hello', { size: 0 })).toEqual({ width: 0, height: 0, ascent: 0, descent: 0 });
  });

  it('文字=“”+尺寸>0→宽度=0、高度=尺寸×1.2', () => {
    expect(fallbackMeasurer('', { size: 10 })).toEqual({ width: 0, height: 12, ascent: 8, descent: 2 });
  });

  it('负 size → 抛错且 message 含具体值', () => {
    expect(() => fallbackMeasurer('x', { size: -1 })).toThrow(/-1/);
    expect(() => fallbackMeasurer('x', { size: -1 })).toThrow(/non-negative/);
  });

  it('NaN size → 抛错', () => {
    expect(() => fallbackMeasurer('x', { size: NaN })).toThrow(/NaN/);
  });

  it('Infinity size → 抛错（非有限输入不放进 Scene）', () => {
    expect(() => fallbackMeasurer('x', { size: Infinity })).toThrow(/Infinity/);
    expect(() => fallbackMeasurer('x', { size: Infinity })).toThrow(/finite/);
  });

  it('组合重音的两种编码均按基字母估宽', () => {
    const font = { size: 10 };
    const base = fallbackMeasurer('e', font).width;
    expect(fallbackMeasurer('é', font).width).toBe(base);
    expect(fallbackMeasurer('e\u0301', font).width).toBe(base);
  });

  it('家庭 emoji 整体占 1em，不为连接符或代理项另加宽度', () => {
    expect(fallbackMeasurer('👨‍👩‍👧', { size: 10 }).width).toBe(10);
  });
});
