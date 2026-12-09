import { describe, expect, it } from 'vitest';

import { fallbackMeasurer } from '../../../../core/src/compile/text';
import type { TextFont } from '../../../../core/src/contract';

const font14: TextFont = { size: 14 };

describe('fallbackMeasurer', () => {
  it('空字符串：width=0，height 仍按 1.2×size', () => {
    expect(fallbackMeasurer('', font14)).toMatchObject({
      width: 0,
      height: 14 * 1.2,
    });
  });

  it('计入数字、冒号与空格各自的前进量', () => {
    expect(fallbackMeasurer('ID:42', { size: 10 }).width).toBeCloseTo(21.21);
    expect(fallbackMeasurer('ID: 42', { size: 10 }).width).toBeCloseTo(23.21);
  });

  it('显式 monospace 中窄字母和宽字母等宽', () => {
    const mono = { size: 10, family: 'monospace' };
    expect(fallbackMeasurer('iiii', mono).width).toBe(24);
    expect(fallbackMeasurer('WWWW', mono).width).toBe(24);
  });

  it('全角汉字和标点占 1em，混排保留 ASCII 标点宽度', () => {
    expect(fallbackMeasurer('输入，', { size: 10 }).width).toBe(30);
    expect(fallbackMeasurer('输入,', { size: 10 }).width).toBeCloseTo(22.49);
  });

  it('height 始终 = size × 1.2，不随文本长度变', () => {
    const a = fallbackMeasurer('a', { size: 10 });
    const b = fallbackMeasurer('a-very-long-line', { size: 10 });

    expect(a.height).toBe(b.height);
    expect(a.height).toBe(12);
  });

  it('size 不同 → width / height 线性缩放', () => {
    const s14 = fallbackMeasurer('abc', { size: 14 });
    const s28 = fallbackMeasurer('abc', { size: 28 });

    expect(s28.width).toBe(s14.width * 2);
    expect(s28.height).toBe(s14.height * 2);
  });

  it('不模拟具体字体、字重与斜体', () => {
    const plain = fallbackMeasurer('abc', { size: 14 });
    const bold = fallbackMeasurer('abc', { size: 14, weight: 700, style: 'italic', family: 'serif' });

    expect(bold).toEqual(plain);
  });
});
