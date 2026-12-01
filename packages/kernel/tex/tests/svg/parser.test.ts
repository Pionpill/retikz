import { describe, expect, it } from 'vitest';

import { RetikzTexError } from '../../src/error';
import { lowerMathJaxSvg } from '../../src/svg';
import { parseSvgTransform } from '../../src/svg/matrix';
import { parsePathD } from '../../src/svg/path-d';

const lowerSvgForTest = (svg: string, fontSize: number) => {
  const result = lowerMathJaxSvg(svg, fontSize);
  if (!result.ok) throw new Error(result.diagnostic.message);
  return result.value;
};

/**
 * SVG path-d 解析 + MathJax SVG → renderer-agnostic 字形 LoweredTex
 */

describe('SVG 结构化错误', () => {
  it('转换失败使用包 RetikzTexError', () => {
    expect(() => parseSvgTransform('rotate(90)')).toThrow(RetikzTexError);
  });
});

describe('[路径-d] parsePathD', () => {
  it('M/L/Z 绝对', () => {
    expect(parsePathD('M0 0 L10 0 L10 10 Z')).toEqual([
      { kind: 'move', to: [0, 0] },
      { kind: 'line', to: [10, 0] },
      { kind: 'line', to: [10, 10] },
      { kind: 'close' },
    ]);
  });

  it('水平/垂直 → 线', () => {
    expect(parsePathD('M0 0 H10 V10')).toEqual([
      { kind: 'move', to: [0, 0] },
      { kind: 'line', to: [10, 0] },
      { kind: 'line', to: [10, 10] },
    ]);
  });

  it('Q + T（T 反射控制点）', () => {
    const cmds = parsePathD('M0 0 Q5 10 10 0 T20 0');

    expect(cmds[0]).toEqual({ kind: 'move', to: [0, 0] });
    expect(cmds[1]).toEqual({ kind: 'quad', control: [5, 10], to: [10, 0] });

    // T 反射：control = 2*current(10,0) - lastCtrl(5,10) = (15,-10)
    expect(cmds[2]).toEqual({ kind: 'quad', control: [15, -10], to: [20, 0] });
  });

  it('C 三次贝塞尔', () => {
    expect(parsePathD('M0 0 C1 2 3 4 5 6')).toEqual([
      { kind: 'move', to: [0, 0] },
      { kind: 'cubic', control1: [1, 2], control2: [3, 4], to: [5, 6] },
    ]);
  });

  it('相对 m/l 累加', () => {
    expect(parsePathD('m1 1 l2 0')).toEqual([
      { kind: 'move', to: [1, 1] },
      { kind: 'line', to: [3, 1] },
    ]);
  });

  it('隐式 lineto（M 后多坐标对）', () => {
    expect(parsePathD('M0 0 1 1 2 2')).toEqual([
      { kind: 'move', to: [0, 0] },
      { kind: 'line', to: [1, 1] },
      { kind: 'line', to: [2, 2] },
    ]);
  });

  it('不支持的弧 A → 抛错', () => {
    expect(() => parsePathD('M0 0 A1 1 0 0 1 10 10')).toThrow();
  });

  it('close 后的数字不会触发不推进的隐式命令循环', () => {
    expect(() => parsePathD('M0 0 Z 1')).toThrow(RetikzTexError);
  });

  it('拒绝指数溢出的非有限坐标', () => {
    expect(() => parsePathD('M1e999 0')).toThrow(RetikzTexError);
  });

  it('拒绝 tokenizer 未消费的非法字符', () => {
    expect(() => parsePathD('M0 0 @ L1 1')).toThrow(RetikzTexError);
  });
});

describe('[下-mathjax-svg] lowerMathJaxSvg', () => {
  // 已知 viewBox + 全局 scale(1,-1) 翻转 + path；fontSize=1000 → scale=1，便于核对坐标
  const svg =
    '<svg viewBox="0 -100 200 150"><g transform="scale(1,-1)">' +
    '<path d="M0 100 L200 100 L200 -50 Z"></path></g></svg>';

  it('坐标：scale(1,-1) 翻转 + viewBox 归一到左上原点 y-down', () => {
    const r = lowerSvgForTest(svg, 1000);

    expect(r.paths[0].commands).toEqual([
      { kind: 'move', to: [0, 0] },
      { kind: 'line', to: [200, 0] },
      { kind: 'line', to: [200, 150] },
      { kind: 'close' },
    ]);
  });

  it('bbox：宽度/高度 = viewBox×比例，深度 = (vbY+vbH)×比例', () => {
    const r = lowerSvgForTest(svg, 1000);

    expect(r.width).toBe(200);
    expect(r.height).toBe(150);
    expect(r.depth).toBe(50);
  });

  it('fontSize 缩放：fontSize=500 → 尺寸减半', () => {
    const r = lowerSvgForTest(svg, 500);

    expect(r.width).toBe(100);
    expect(r.height).toBe(75);
  });

  it('嵌套 translate 字形偏移累积', () => {
    const s = '<svg viewBox="0 0 100 100"><g transform="translate(10,20)">' + '<path d="M0 0 L5 0"></path></g></svg>';
    const r = lowerSvgForTest(s, 1000);

    expect(r.paths[0].commands).toEqual([
      { kind: 'move', to: [10, 20] },
      { kind: 'line', to: [15, 20] },
    ]);
  });

  it('嵌套 translate 与 compound scale 按父矩阵 × 子矩阵复合', () => {
    const s =
      '<svg viewBox="0 0 100 100"><g transform="translate(10,20)">' +
      '<g transform="scale(2,3)"><path d="M1 2 L3 4"></path></g></g></svg>';
    const r = lowerSvgForTest(s, 1000);

    expect(r.paths[0].commands).toEqual([
      { kind: 'move', to: [12, 26] },
      { kind: 'line', to: [16, 32] },
    ]);
  });

  it('compound translate + scale(1,-1) 保留负缩放方向', () => {
    const s =
      '<svg viewBox="0 0 100 100"><g transform="translate(0,10) scale(1,-1)">' +
      '<path d="M2 3 L4 5"></path></g></svg>';
    const r = lowerSvgForTest(s, 1000);

    expect(r.paths[0].commands).toEqual([
      { kind: 'move', to: [2, 7] },
      { kind: 'line', to: [4, 5] },
    ]);
  });

  it('rect（分数线）→ 矩形子路径', () => {
    const s = '<svg viewBox="0 0 100 100"><g><rect x="0" y="0" width="50" height="4"></rect></g></svg>';
    const r = lowerSvgForTest(s, 1000);

    expect(r.paths[0].commands.filter(c => c.kind === 'move')).toHaveLength(1);
    expect(r.paths[0].commands.some(c => c.kind === 'close')).toBe(true);
  });

  it('<defs>/<use> 解引用（fontCache local）：defs path 不直接 emit，use 引用 + 偏移', () => {
    const s =
      '<svg viewBox="0 0 100 100" xmlns:xlink="http://www.w3.org/1999/xlink">' +
      '<defs><path id="g1" d="M0 0 L10 0"></path></defs>' +
      '<g><use data-c="67" xlink:href="#g1" x="5" y="20"></use></g></svg>';
    const r = lowerSvgForTest(s, 1000);

    // defs 内的 path 不直接 emit；仅经 use 解引用一次（+ x/y 偏移）
    expect(r.paths[0].commands).toEqual([
      { kind: 'move', to: [5, 20] },
      { kind: 'line', to: [15, 20] },
    ]);
  });

  it('<use> 同时应用自身 transform 与 x/y 偏移', () => {
    const s =
      '<svg viewBox="0 0 100 100" xmlns:xlink="http://www.w3.org/1999/xlink">' +
      '<defs><path id="g1" d="M0 0 L10 0"></path></defs>' +
      '<use xlink:href="#g1" x="5" y="10" transform="scale(2)"></use></svg>';
    const r = lowerSvgForTest(s, 1000);

    expect(r.paths[0].commands).toEqual([
      { kind: 'move', to: [10, 20] },
      { kind: 'line', to: [30, 20] },
    ]);
  });

  it('嵌套 group 下的 <use> 按父变换 × 自身变换 × x/y 偏移复合', () => {
    const s =
      '<svg viewBox="0 0 100 100" xmlns:xlink="http://www.w3.org/1999/xlink">' +
      '<defs><path id="g1" d="M1 2 L3 4"></path></defs>' +
      '<g transform="translate(10,20)"><use xlink:href="#g1" x="5" y="7" transform="scale(2)"></use></g>' +
      '</svg>';
    const r = lowerSvgForTest(s, 1000);

    expect(r.paths[0].commands).toEqual([
      { kind: 'move', to: [22, 38] },
      { kind: 'line', to: [26, 42] },
    ]);
  });

  it('无 viewBox → malformed-svg', () => {
    expect(lowerMathJaxSvg('<svg><path d="M0 0"></path></svg>', 14)).toMatchObject({ ok: false });
  });

  it.each([0, -1, -Infinity, Infinity, NaN])('非正数或非有限 fontSize → malformed-svg：%j', fontSize => {
    expect(lowerMathJaxSvg('<svg viewBox="0 0 1 1"></svg>', fontSize)).toMatchObject({
      ok: false,
      diagnostic: {
        kind: 'malformed-svg',
        message: 'SVG font size must be a positive finite number.',
      },
    });
  });

  it('合法但未支持的 transform 归为 unsupported-svg', () => {
    const s = '<svg viewBox="0 0 100 100"><g transform="rotate(90)"><path d="M0 0 L5 0"></path></g></svg>';

    expect(lowerMathJaxSvg(s, 1000)).toMatchObject({
      ok: false,
      diagnostic: { kind: 'unsupported-svg' },
    });
  });

  it('合法但未支持的 path 命令归为 unsupported-svg', () => {
    const s = '<svg viewBox="0 0 100 100"><path d="M0 0 A1 1 0 0 1 10 10"></path></svg>';

    expect(lowerMathJaxSvg(s, 1000)).toMatchObject({
      ok: false,
      diagnostic: { kind: 'unsupported-svg' },
    });
  });

  it('transform 参数为 NaN 时归为 malformed-svg', () => {
    const s = '<svg viewBox="0 0 100 100"><g transform="translate(foo,20)"><path d="M0 0 L5 0"></path></g></svg>';

    expect(lowerMathJaxSvg(s, 1000)).toMatchObject({
      ok: false,
      diagnostic: { kind: 'malformed-svg' },
    });
  });

  it('matrix transform 参数不足时归为 malformed-svg', () => {
    const s = '<svg viewBox="0 0 100 100"><g transform="matrix(1 0 0)"><path d="M0 0 L5 0"></path></g></svg>';

    expect(lowerMathJaxSvg(s, 1000)).toMatchObject({ ok: false });
  });

  it('非正尺寸 viewBox → malformed-svg', () => {
    expect(lowerMathJaxSvg('<svg viewBox="0 0 0 0"></svg>', 14)).toMatchObject({ ok: false });
  });
});

it('隐式命令保留指数数值；第一条命令必须是 moveto', () => {
  expect(parsePathD('M0 0 L1 1 1e2 2')).toEqual(parsePathD('M0 0 L1 1 L100 2'));
  expect(() => parsePathD('L5 5')).toThrow(RetikzTexError);
});
it('基线落在 viewBox 之外时返回诊断而非无效度量', () => {
  expect(lowerMathJaxSvg('<svg viewBox="0 100 1000 1000"><path d="M0 0L5 5"/></svg>', 20)).toMatchObject({
    ok: false,
    diagnostic: { kind: 'malformed-svg' },
  });
});
