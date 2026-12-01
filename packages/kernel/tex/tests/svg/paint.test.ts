import { describe, expect, it } from 'vitest';

import { lowerMathJaxSvg } from '../../src/svg';

const lowerSvgForTest = (svg: string, fontSize: number) => {
  const result = lowerMathJaxSvg(svg, fontSize);
  if (!result.ok) throw new Error(result.diagnostic.message);
  return result.value;
};

describe('[lower-mathjax-svg] 可绘制绘制契约', () => {
  it('按文档顺序输出 path / rect / line / polygon，并物化 paint 三态', () => {
    const result = lowerSvgForTest(
      '<svg viewBox="0 0 100 100" color="purple">' +
        '<path d="M0 0 L10 0" fill="currentColor" stroke="none"/>' +
        '<rect x="10" y="10" width="20" height="5" style="fill:gold;fill-opacity:.5"/>' +
        '<line x1="0" y1="20" x2="20" y2="20" stroke="currentColor" stroke-width="2"/>' +
        '<polygon points="0,30 10,30 5,40" fill="none" stroke="teal"/>' +
        '</svg>',
      1000,
    );

    expect(result.paths).toHaveLength(4);
    expect(result.paths.map(path => [path.fill, path.stroke])).toEqual([
      [{ kind: 'color', value: 'purple' }, { kind: 'none' }],
      [{ kind: 'color', value: 'gold' }, { kind: 'none' }],
      [{ kind: 'none' }, { kind: 'color', value: 'purple' }],
      [{ kind: 'none' }, { kind: 'color', value: 'teal' }],
    ]);
    expect(result.paths[1].fillOpacity).toBe(0.5);
    expect(result.paths[2].strokeWidth).toBe(2);
  });

  it('宿主哨兵只在未设置内部 color 时保留 currentColor', () => {
    const result = lowerSvgForTest('<svg viewBox="0 0 10 10"><path d="M0 0 L1 1" fill="currentColor"/></svg>', 1000);

    expect(result.paths[0].fill).toEqual({ kind: 'currentColor' });
  });

  it('<use> 合成引用模板与实例自身的 opacity', () => {
    const result = lowerSvgForTest(
      '<svg viewBox="0 0 10 10">' +
        '<defs><path id="glyph" d="M0 0 L1 1" opacity=".5"/></defs>' +
        '<use href="#glyph" opacity=".5"/>' +
        '</svg>',
      1000,
    );

    expect(result.paths[0].opacity).toBe(0.25);
  });

  it.each([
    ['nested svg', '<svg viewBox="0 0 10 10"><svg viewBox="0 0 1 1"><path d="M0 0"/></svg></svg>'],
    ['text', '<svg viewBox="0 0 10 10"><text>x</text></svg>'],
    [
      'clip-path presentation attribute',
      '<svg viewBox="0 0 10 10"><defs><clipPath id="clip"><path d="M0 0H5V5Z"/></clipPath></defs><g clip-path="url(#clip)"><path d="M0 0H10V10Z"/></g></svg>',
    ],
    [
      'multi-child group opacity',
      '<svg viewBox="0 0 10 10"><g opacity=".5"><path d="M0 0"/><path d="M1 1"/></g></svg>',
    ],
  ])('%s 令整次 lowering 返回 unsupported-svg', (_name, svg) => {
    const result = lowerMathJaxSvg(svg, 1000);

    expect(result).toMatchObject({ ok: false, diagnostic: { kind: 'unsupported-svg' } });
  });

  it('可见描边只接受 similarity transform，并按统一缩放调整 strokeWidth', () => {
    const accepted = lowerSvgForTest(
      '<svg viewBox="0 0 20 20"><g transform="scale(2)"><path d="M0 0 L1 1" fill="none" stroke="red" stroke-width="3"/></g></svg>',
      1000,
    );

    expect(accepted.paths[0].strokeWidth).toBe(6);

    const rejected = lowerMathJaxSvg(
      '<svg viewBox="0 0 20 20"><g transform="scale(2,1)"><path d="M0 0 L1 1" fill="none" stroke="red" stroke-width="3"/></g></svg>',
      1000,
    );

    expect(rejected).toMatchObject({ ok: false, diagnostic: { kind: 'unsupported-svg' } });
  });
});

it('继承字形虚线与端帽并按字号缩放长度', () => {
  const glyph = lowerSvgForTest(
    '<svg viewBox="0 0 100 100"><g stroke="red" stroke-linecap="round" stroke-linejoin="bevel" stroke-dasharray="4 2" stroke-dashoffset="1"><path d="M0 0 L10 0"/></g></svg>',
    1000,
  ).paths[0];
  expect(glyph).toMatchObject({ strokeLinecap: 'round', strokeLinejoin: 'bevel', dashPattern: [4, 2], dashOffset: 1 });
});
