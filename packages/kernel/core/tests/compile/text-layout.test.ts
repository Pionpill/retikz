import { describe, expect, it } from 'vitest';

import { layoutNodeContent } from '../../src/compile/node/content';
import { layoutTextBlock } from '../../src/compile/text';
import type { CanonicalNode } from '../../src/resolve';
import { resolveTextBlock } from '../../src/resolve/text';

const font = { size: 10 };
const resolveContext = { rootFontSize: 10, inheritedFont: font, gatingOn: false };
const context = {
  font,
  measureText: (text: string) => ({
    width: [...new Intl.Segmenter().segment(text)].length * 5,
    height: 10,
    ascent: 8,
    descent: 2,
  }),
  warn: () => {},
};

/** 经文本块解析消费单个作者行 */
const resolveTestLine = (
  source: Parameters<typeof resolveTextBlock>[0]['text'][number],
  lineContext: Parameters<typeof resolveTextBlock>[1],
) => resolveTextBlock({ text: [source] }, lineContext).lines[0];

describe('共享文本块布局', () => {
  it('空的作者行仍保留行级字号占位', () => {
    const lines = [resolveTestLine({ text: '', font: { size: 40 } }, resolveContext)];
    const block = layoutTextBlock(lines, { lineHeight: 12 }, context);
    expect(block.height).toBe(40);
    expect(block.lines).toHaveLength(1);
  });
  it('按整行测量字距，不因词边界拆开输出片段', () => {
    const lines = [resolveTestLine('a b', resolveContext)];
    const block = layoutTextBlock(
      lines,
      { lineHeight: 12, maxTextWidth: 10 },
      {
        ...context,
        measureText: text => ({ width: text === 'a b' ? 9 : text.length * 4, height: 10, ascent: 8, descent: 2 }),
      },
    );
    expect(block.width).toBe(9);
    expect(block.lines).toHaveLength(1);
    expect(block.lines[0].lineLayout.pieces).toMatchObject([{ kind: 'text', text: 'a b', width: 9 }]);
  });

  it('换行处不生成只包含分隔空格的物理行', () => {
    const lines = [resolveTestLine('ab cd', resolveContext)];
    const block = layoutTextBlock(lines, { lineHeight: 12, maxTextWidth: 10 }, context);
    expect(
      block.lines.map(line => line.lineLayout.pieces.map(piece => (piece.kind === 'text' ? piece.text : '')).join('')),
    ).toEqual(['ab', 'cd']);
  });
  it.each([undefined, 10])('宽度限制为 %s 时硬换行保留空行与统一行槽', maxTextWidth => {
    const lines = [resolveTestLine('a\n\nb', resolveContext)];
    const block = layoutTextBlock(lines, { lineHeight: 20, maxTextWidth }, context);
    expect(block.height).toBe(60);
    expect(block.lines.map(line => line.baselineOffset)).toEqual([13, 33, 53]);
    expect(block.lines.map(line => line.sourceLineIndex)).toEqual([0, 0, 0]);
  });

  it('长文字按字素折行并保留片段来源', () => {
    const lines = [
      resolveTestLine(
        {
          segments: [
            { text: 'ábc', fill: 'red' },
            { text: 'de', fill: 'blue' },
          ],
        },
        resolveContext,
      ),
    ];
    const block = layoutTextBlock(lines, { lineHeight: 12, maxTextWidth: 10 }, context);
    expect(block.width).toBe(10);
    expect(
      block.lines.map(line =>
        line.lineLayout.pieces
          .filter(piece => piece.kind === 'text')
          .map(piece => piece.text)
          .join(''),
      ),
    ).toEqual(['áb', 'cd', 'e']);
    expect(block.lines[1].lineLayout.pieces.map(piece => piece.segmentIndex)).toEqual([0, 1]);
  });

  it('不可拆公式超宽时独占一行且后续文字仍可继续布局', () => {
    const lines = [resolveTestLine({ segments: [{ text: 'a' }, { tex: 'x' }, { text: 'b' }] }, resolveContext)];
    const block = layoutTextBlock(
      lines,
      { lineHeight: 12, maxTextWidth: 10 },
      {
        ...context,
        lowerTex: () => ({ width: 30, height: 15, depth: 3, paths: [] }),
      },
    );
    expect(block.lines.map(line => line.lineLayout.width)).toEqual([5, 30, 5]);
    expect(block.height).toBe(39);
  });

  it('跨片段折行保留内部空片段的行高与后续公式来源', () => {
    const block = layoutTextBlock(
      [
        {
          segments: [
            { text: 'ab', font },
            { text: '', font: { size: 40 } },
            { text: 'cd', font },
            { tex: 'x', fontSize: 10 },
            { text: '', font },
            { text: 'ef', font },
          ],
        },
      ],
      { lineHeight: 12, maxTextWidth: 20 },
      {
        ...context,
        measureText: (text, currentFont) => ({
          width: text.length * 5,
          height: currentFont.size,
          ascent: currentFont.size * 0.8,
          descent: currentFont.size * 0.2,
        }),
        lowerTex: () => ({ width: 10, height: 12, depth: 3, paths: [] }),
      },
    );
    expect(block.width).toBe(20);
    expect(block.height).toBe(52);
    expect(block.lines.map(line => line.baselineOffset)).toEqual([32, 49]);
    expect(block.lines.map(line => line.lineLayout.pieces.map(piece => piece.segmentIndex))).toEqual([
      [0, 1, 2],
      [3, 4, 5],
    ]);
    expect(block.lines[1].lineLayout.pieces).toMatchObject([
      { kind: 'math', x: 0 },
      { kind: 'text', text: '', x: 10 },
      { kind: 'text', text: 'ef', x: 10 },
    ]);
  });
});

describe('可见行与文本溢出', () => {
  it.each([
    ['ABCD', 'trim', 'AB'],
    ['A👩‍💻BC', 'ellipsis', 'A…'],
    ['AB', 'ellipsis', 'AB'],
  ] as const)('nowrap %s / %s → %s', (text, mode, expected) => {
    const block = layoutTextBlock(
      [resolveTestLine(text, resolveContext)],
      { lineHeight: 10, maxTextWidth: 10, textWrap: 'nowrap', textOverflow: { mode } },
      context,
    );
    expect(
      block.lines.map(line => line.lineLayout.pieces.map(piece => (piece.kind === 'text' ? piece.text : '')).join('')),
    ).toEqual([expected]);
  });

  it('第四行存在时只在第三行省略，隐藏行不撑大盒子', () => {
    const source = resolveTestLine('A\nB\nCD\nEF', resolveContext);
    const block = layoutTextBlock(
      [source],
      { lineHeight: 10, maxTextWidth: 10, textOverflow: { mode: 'ellipsis', maxLines: 3 } },
      context,
    );
    expect(block.height).toBe(30);
    expect(block.lines[2].lineLayout.pieces.map(piece => (piece.kind === 'text' ? piece.text : '')).join('')).toBe(
      'C…',
    );
  });
});

describe('省略与截断的边界', () => {
  it.each([
    ['ab\nc', undefined, 1, 'ab…'],
    ['ab\nc', 10, 1, 'a…'],
    ['ab\nc', 5, 1, '…'],
    ['ab\nc', 4, 1, ''],
    ['a\n\nc', 10, 2, 'a|…'],
    ['ab\nc', 10, 2, 'ab|c'],
  ] as const)('限行与宽度预算分别生效 %j / %s / %s', (text, maxTextWidth, maxLines, expected) => {
    const block = layoutTextBlock(
      [resolveTestLine(text, resolveContext)],
      { textWrap: 'nowrap', lineHeight: 10, maxTextWidth, textOverflow: { mode: 'ellipsis', maxLines } },
      context,
    );
    expect(
      block.lines.map(line => line.lineLayout.pieces.map(p => (p.kind === 'text' ? p.text : '')).join('')).join('|'),
    ).toBe(expected);
  });
  it.each(['…', 'abc…'])('非法候选 %s 的测量结果保留原有诊断', invalid => {
    expect(() =>
      layoutTextBlock(
        [resolveTestLine('abcd', resolveContext)],
        { textWrap: 'nowrap', lineHeight: 10, maxTextWidth: 5, textOverflow: { mode: 'ellipsis' } },
        { ...context, measureText: text => ({ width: text === invalid ? Infinity : text.length * 5, height: 10 }) },
      ),
    ).toThrow(/invalid width/);
  });
  it('不以样式分界拆开字素', () => {
    const source = resolveTestLine(
      {
        segments: [
          { text: 'a', fill: 'red' },
          { text: '\u0301b', fill: 'blue' },
        ],
      },
      resolveContext,
    );
    const block = layoutTextBlock(
      [source],
      { textWrap: 'nowrap', lineHeight: 10, maxTextWidth: 5, textOverflow: { mode: 'trim' } },
      context,
    );
    expect(block.lines[0].lineLayout.pieces).toEqual([]);
  });
  it('最终显示宽度不单调时仍保留最长前缀', () => {
    const block = layoutTextBlock(
      [resolveTestLine('abcd', resolveContext)],
      { textWrap: 'nowrap', lineHeight: 10, maxTextWidth: 5, textOverflow: { mode: 'ellipsis' } },
      { ...context, measureText: text => ({ width: text === 'abc…' ? 5 : text.length * 5, height: 10 }) },
    );
    expect(block.lines[0].lineLayout.pieces).toMatchObject([{ text: 'abc…', width: 5 }]);
  });
});

it.each(['trim', 'ellipsis', 'clip'] as const)('行内公式是原子内容：%s', mode => {
  const source = {
    segments: [
      { text: 'A', font },
      { tex: 'x', fontSize: 10 },
      { text: 'B', font },
    ],
  };
  const block = layoutTextBlock(
    [source],
    { lineHeight: 10, textWrap: 'nowrap', maxTextWidth: 10, textOverflow: { mode } },
    { ...context, lowerTex: () => ({ width: 50, height: 12, depth: 3, paths: [] }) },
  );
  const line = block.lines[0].lineLayout;
  if (mode === 'clip') {
    expect(line.clipHeight).toBe(12);
    expect(line.pieces.map(p => p.kind)).toEqual(['text', 'math', 'text']);
  } else {
    expect(line.pieces.map(p => (p.kind === 'text' ? p.text : null)).join('')).toBe(mode === 'ellipsis' ? 'A…' : 'A');
  }
});

describe('最小固有宽度与溢出策略', () => {
  it.each(['clip', 'trim', 'ellipsis'] as const)('普通与混排正文配置 %s 时最小宽度可缩至 0，自然宽度保持完整', mode => {
    const plainText = resolveTextBlock(
      { text: 'CanonicalNodeBoundary', textWrap: 'nowrap', textOverflow: { mode, maxLines: 1 } },
      resolveContext,
    );
    const plainCanon = { text: plainText } as CanonicalNode;
    const plainMin = layoutNodeContent({
      canon: plainCanon,
      measureText: context.measureText,
      lineHeight: 12,
      minimumTextWidth: true,
    });
    const plainNatural = layoutNodeContent({
      canon: plainCanon,
      measureText: context.measureText,
      lineHeight: 12,
      minimumTextWidth: false,
    });
    expect(plainMin.textWidth).toBe(0);
    expect(plainMin.textHeight).toBe(12);
    expect(plainNatural.textWidth).toBe('CanonicalNodeBoundary'.length * 5);

    const inlineText = resolveTextBlock(
      {
        text: [{ segments: [{ text: 'foo' }, { tex: 'x' }, { text: 'bar' }] }],
        textWrap: 'wrap',
        textOverflow: { mode, maxLines: 1 },
      },
      resolveContext,
    );
    const inlineCanon = { text: inlineText } as CanonicalNode;
    const texLowering = { lowerTex: () => ({ width: 40, height: 12, depth: 2, paths: [] }), warn: () => {} };
    const inlineMin = layoutNodeContent({
      canon: inlineCanon,
      measureText: context.measureText,
      texLowering,
      lineHeight: 12,
      minimumTextWidth: true,
    });
    const inlineNatural = layoutNodeContent({
      canon: inlineCanon,
      measureText: context.measureText,
      texLowering,
      lineHeight: 12,
      minimumTextWidth: false,
    });
    expect(inlineMin.textWidth).toBe(0);
    expect(inlineNatural.textWidth).toBe(70);
  });
});
