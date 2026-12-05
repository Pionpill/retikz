import type { IRNode, IRPath, IRPathLabel, IRScene, IRTextBlock, TextPrimitive } from '@retikz/core';
import { definePath, PathSchema, TextLayoutSchema } from '@retikz/core';
import { describe, expect, it } from 'vitest';
import { literal } from 'zod';

import { WeaveManager } from '../../../src/weave';
import { compileTestResult } from '../../helpers/compilation';
import { flattenPrims } from '../../helpers/flatten';

const measureText = (text: string) => ({ width: [...text].length * 5, height: 10, ascent: 8, descent: 2 });
const layout = { textAlign: 'end' as const, lineHeight: 20, maxTextWidth: 10 };
const font = { size: 10 };

const primitivesOf = (child: IRScene['children'][number]) =>
  flattenPrims(compileTestResult({ type: 'scene', version: 1, children: [child] }, { measureText }).scene.primitives)
    .filter((primitive): primitive is TextPrimitive => primitive.type === 'text')
    .flatMap(primitive =>
      primitive.lines.map((line, index) => ({
        text: line.text,
        x:
          primitive.x -
          (primitive.align === 'start' ? 0 : measureText(line.text).width / (primitive.align === 'end' ? 1 : 2)),
        y: primitive.y + index * primitive.lineHeight,
        fontSize: line.fontSize ?? primitive.fontSize,
        fill: line.fill ?? primitive.fill,
        opacity: (line.opacity ?? 1) * (primitive.opacity ?? 1),
      })),
    );

const pathOf = (label: IRPathLabel): IRPath => ({
  type: 'path',
  label: { side: 'center', interrupt: false, ...label },
  children: [
    { type: 'step', kind: 'move', to: [-100, 0] },
    { type: 'step', kind: 'line', to: [100, 0] },
  ],
});

describe('正文和标签共享文本能力', () => {
  it('路径标签折行与透明度更新后的增量结果等同完整编译', () => {
    const initial = { ...pathOf({ text: 'abcd', font }), id: 'path-text' };
    const input: IRScene = { type: 'scene', version: 1, children: [initial] };
    const manager = new WeaveManager(input, { measureText });
    manager.mount();
    const next = { ...pathOf({ text: 'abcdef', font, ...layout, opacity: 0.5 }), id: 'path-text' };
    const update = manager.prepareUpdate({
      patched: [
        { kind: 'update', target: { kind: 'id', scopeId: manager.root.scopeId, id: 'path-text' }, input: next },
      ],
    });
    expect(update.compilation.result).toEqual(compileTestResult({ ...input, children: [next] }, { measureText }));
    update.commit();
    update.finish();
  });
  it('Definition 动态宿主与边界标签复用确定态文本和折行', () => {
    const source = { text: 'abcd', font, ...layout, opacity: 0.5 };
    const definition = definePath({
      name: 'shared-labels',
      schema: PathSchema.extend({ kind: literal('shared-labels') }),
      compile: context => {
        const canon = context.resolveHostLabel(source);
        expect(canon.text.lines[0].segments).toMatchObject([{ text: 'abcd' }]);
        expect(canon.text.lineHeight).toBe(20);
        const host = context.emitHostLabels({
          sourcePath: ['label'],
          labels: [canon],
          samples: [{ point: [0, 0], tangent: [1, 0] }],
        });
        const boundary = context.emitBoundaryLabels([
          { label: source, point: [100, 0], outward: [1, 0], sourcePath: ['kindOptions', 'label'] },
        ]);
        return context.wrapOutput({ primitives: [...host, ...boundary], boundsPoints: [] });
      },
    });
    const output = compileTestResult(
      { type: 'scene', version: 1, children: [{ type: 'path', kind: 'shared-labels', style: { opacity: 0.5 } }] },
      { measureText, paths: [definition] },
    );
    const text = flattenPrims(output.scene.primitives).filter(primitive => primitive.type === 'text');
    expect(text.flatMap(primitive => primitive.lines.map(line => line.text))).toEqual(['ab', 'cd', 'ab', 'cd']);
    expect(text.map(primitive => primitive.opacity)).toEqual([0.25, 0.25, 0.25, 0.25]);
    expect(text[1].y - text[0].y).toBe(20);
    expect(text[3].y - text[2].y).toBe(20);
  });
  it('文本宽度、行高和透明度更新后的增量结果等同完整编译', () => {
    const initial: IRNode = {
      type: 'node',
      id: 'text',
      text: 'abcd',
      label: { text: 'label', ...layout },
      style: { font },
    };
    const input: IRScene = { type: 'scene', version: 1, children: [initial] };
    const manager = new WeaveManager(input, { measureText });
    manager.mount();
    for (const width of [10, 30]) {
      const next: IRNode = {
        ...initial,
        text: 'abcdef',
        layout: { ...layout, maxTextWidth: width },
        label: { text: 'label\nnext', ...layout, maxTextWidth: width, opacity: 0.5 },
      };
      const update = manager.prepareUpdate({
        patched: [{ kind: 'update', target: { kind: 'id', scopeId: manager.root.scopeId, id: 'text' }, input: next }],
      });
      expect(update.compilation.result).toEqual(compileTestResult({ ...input, children: [next] }, { measureText }));
      update.commit();
      update.finish();
    }
  });
  it.each<IRTextBlock>(['abcd\nx', [{ segments: [{ text: 'abcd\nx' }] }]])(
    '三类宿主使用相同折行、行高和对齐：%j',
    text => {
      const body: IRNode = { type: 'node', text, layout, style: { font } };
      const label = { text, font, ...layout };
      const expected = primitivesOf(body);
      expect(expected.map(line => line.text)).toEqual(['ab', 'cd', 'x']);
      expect(expected.map(line => line.y)).toEqual([-17, 3, 23]);
      expect(primitivesOf({ type: 'node', label: { ...label, position: 'center' } })).toEqual(expected);
      expect(primitivesOf(pathOf(label))).toEqual(expected);
    },
  );

  it.each([0, 0.5])('标签透明度逐层相乘并保留零：%s', opacity => {
    const text: IRTextBlock = [{ opacity: 0.5, segments: [{ text: 'x', opacity: 0.5 }] }];
    const label = { text, opacity, font };
    const node: IRNode = { type: 'node', style: { opacity: 0.5 }, label: { ...label, position: 'center' } };
    const path = { ...pathOf(label), style: { opacity: 0.5 } };
    expect(primitivesOf(node)[0].opacity).toBe(opacity * 0.5 * 0.5);
    expect(primitivesOf(path)[0].opacity).toBe(0.5 * opacity * 0.5 * 0.5);
  });
});

describe('文本裁绘与限行', () => {
  it.each([
    { textWrap: 'break' },
    { textOverflow: 'wrap' },
    { textOverflow: {} },
    { textOverflow: { mode: 'unknown' } },
    { textOverflow: { mode: 'clip', maxLines: 0 } },
    { textOverflow: { mode: 'ellipsis', maxLines: 1.5 } },
  ])('入口拒绝非法策略 %j', value => {
    expect(TextLayoutSchema.safeParse(value).success).toBe(false);
  });
  const crop = { textWrap: 'nowrap', textOverflow: { mode: 'clip' }, maxTextWidth: 10 } as const;
  const source = { text: 'abcd', font, ...crop };
  it.each<IRScene['children'][number]>([
    { type: 'node', text: source.text, layout: crop },
    { type: 'node', label: source },
    pathOf(source),
  ])('宿主在 Scene 中仅裁超宽行', child => {
    const result = compileTestResult({ type: 'scene', version: 1, children: [child] }, { measureText }).scene;
    const groups = flattenPrims(result.primitives).filter(p => p.type === 'group' && p.clipRef !== undefined);
    expect(groups).toHaveLength(1);
    expect(result.resources.clips).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      clipRef: result.resources.clips[0].id,
      children: [{ type: 'text', lines: [{ text: 'abcd' }] }],
    });
  });

  it('裁绘固定矩形扣除 padding 不会误报几何失败', () => {
    for (const width of [10, 20]) {
      const result = compileTestResult(
        {
          type: 'scene',
          version: 1,
          children: [
            { type: 'node', text: 'abcdefghij', layout: { ...crop, maxTextWidth: 100, width, padding: { x: 5 } } },
          ],
        },
        { measureText },
      ).scene;
      expect(result.resources.clips.length).toBe(width === 10 ? 0 : 1);
    }
  });
  it('圆形固定宽度在采样点之间只有一个可行折行断点', () => {
    const text = 'a'.repeat(52);
    const node: IRNode = {
      type: 'node',
      shape: 'circle',
      text,
      layout: {
        width: 41.233,
        padding: 0,
        lineHeight: 16,
        textOverflow: { mode: 'clip' },
      },
    };
    const scene = compileTestResult(
      { type: 'scene', version: 1, children: [node] },
      { measureText: value => ({ width: value.length, height: 16 }) },
    ).scene;
    expect(
      flattenPrims(scene.primitives)
        .filter(p => p.type === 'text')
        .flatMap(p => p.lines.map(line => line.text)),
    ).toEqual([text.slice(0, 26), text.slice(26)]);
  });
  it('圆形存在中间可行预算时不会因两端过宽失败', () => {
    const result = compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [
          {
            type: 'node',
            shape: 'circle',
            text: 'abcd',
            layout: { lineHeight: 10, width: 30, padding: 0, textOverflow: { mode: 'clip' } },
          },
        ],
      },
      { measureText: text => ({ width: text.length * 10, height: 10 }) },
    ).scene;
    expect(
      flattenPrims(result.primitives)
        .filter(p => p.type === 'text')
        .flatMap(p => p.lines.map(l => l.text)),
    ).toEqual(['ab', 'cd']);
  });
  it('增量添加、保留及移除 Path 裁区与完整编译一致', () => {
    const first = { ...pathOf({ text: 'abcd' }), id: 'p' };
    const input: IRScene = { type: 'scene', version: 1, children: [first] };
    const manager = new WeaveManager(input, { measureText });
    manager.mount();
    for (const label of [source, { ...source, side: 'top' as const }, { text: 'ok' }]) {
      const next = { ...pathOf(label), id: 'p' };
      const update = manager.prepareUpdate({
        patched: [{ kind: 'update', target: { kind: 'id', scopeId: manager.root.scopeId, id: 'p' }, input: next }],
      });
      expect(update.compilation.result).toEqual(compileTestResult({ ...input, children: [next] }, { measureText }));
      update.commit();
      update.finish();
    }
  });
  it.each(['forward', 'copy', 'edit'] as const)('自定义 Path 转交宿主文本组：%s', mode => {
    const definition = definePath({
      name: 'host-clip',
      schema: PathSchema.extend({ kind: literal('host-clip') }),
      compile: context => {
        const labels = context
          .emitHostLabels({
            labels: [context.resolveHostLabel(source)],
            samples: [{ point: [0, 0], tangent: [1, 0] }],
            sourcePath: ['label'],
          })
          .concat(
            context.emitBoundaryLabels([{ label: source, point: [0, 0], outward: [1, 0], sourcePath: ['label'] }]),
          );
        const group = flattenPrims(labels).find(p => p.type === 'group' && p.clipRef !== undefined);
        if (group?.type !== 'group') throw new Error('missing host text clip');
        if (mode === 'edit') group.children = [];
        return { primitives: mode === 'copy' ? [{ ...group }] : labels, boundsPoints: [] };
      },
    });
    const run = () =>
      compileTestResult(
        { type: 'scene', version: 1, children: [{ type: 'path', kind: 'host-clip' }] },
        { measureText, paths: [definition] },
      );
    if (mode === 'forward')
      expect(
        flattenPrims(run().scene.primitives).filter(p => p.type === 'group' && p.clipRef !== undefined),
      ).toHaveLength(2);
    else expect(run).toThrow(/clip/i);
  });
});

it('标签显式溢出对象替换宿主默认上限；零宽几何冲突与隐藏正文分开处理', () => {
  const child: IRNode = { type: 'node', text: 'x', label: { text: 'A\nB', textOverflow: { mode: 'truncate' } } };
  const scene: IRScene = {
    version: 1,
    type: 'scene',
    children: [
      {
        type: 'scope',
        defaults: { node: { label: { textOverflow: { mode: 'ellipsis', maxLines: 1 } } } },
        children: [child],
      },
    ],
  };
  const result = compileTestResult(scene, { measureText });
  expect(
    flattenPrims(result.scene.primitives)
      .filter(p => p.type === 'text')
      .flatMap(p => p.lines.map(l => l.text)),
  ).toEqual(['x', 'A', 'B']);
  expect(() =>
    primitivesOf({ type: 'node', text: 'abcdef', layout: { width: 5, padding: 0, textWrap: 'nowrap' } }),
  ).toThrow(/width/);
  expect(() =>
    primitivesOf({
      type: 'node',
      text: 'abcdef',
      layout: { width: 5, padding: { x: 5 }, textOverflow: { mode: 'truncate' } },
    }),
  ).toThrow(/width/);
});

it('标准描边允许转交本次宿主裁绘组，不接受上一次 Definition 调用的组', () => {
  const source = { text: 'abcd', font, ...layout, textWrap: 'nowrap', textOverflow: { mode: 'clip' } } as const;
  let previous: ReturnType<typeof flattenPrims> | undefined;
  const definition = definePath({
    name: 'forward-stroke',
    schema: PathSchema.extend({ kind: literal('forward-stroke') }),
    compile: context => {
      const stroke = context.emitStroke();
      if (!stroke) return null;
      const current = Array.from(stroke.primitives);
      const primitives = previous ?? current;
      previous = current;
      return { ...stroke, primitives };
    },
  });
  const child = { ...pathOf(source), kind: 'forward-stroke', label: source };
  const compile = (children: IRScene['children']) =>
    compileTestResult({ version: 1, type: 'scene', children }, { measureText, paths: [definition] });
  expect(compile([child]).scene.resources.clips).toHaveLength(1);
  expect(() => compile([child])).toThrow(/clipRef/);
});

it('路径标签裁绘组内图元与裁区坐标按场景精度舍入', () => {
  const result = compileTestResult(
    {
      version: 1,
      type: 'scene',
      children: [
        pathOf({
          text: 'abcdef',
          font: { size: 14 },
          maxTextWidth: 10.12345,
          textWrap: 'nowrap',
          textOverflow: { mode: 'clip' },
        }),
      ],
    },
    { measureText: text => ({ width: text.length * 5.12345, height: 14 }), precision: 2 },
  ).scene;
  const text = flattenPrims(result.primitives).find(p => p.type === 'text');
  expect(text?.type).toBe('text');
  if (text?.type === 'text') {
    expect(text.lineHeight).toBe(16.8);
    expect(text.measuredWidth).toBe(30.74);
  }
  const corners = result.resources.clips[0].path.commands.flatMap(command => ('to' in command ? command.to : []));
  expect(corners.every(value => Math.abs(value - Math.round(value * 100) / 100) < 1e-12)).toBe(true);
});
