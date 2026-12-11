import type {
  AnyCompositeDefinition,
  CompileWarning,
  GroupPrimitive,
  IRChild,
  IRNode,
  LayoutChildResult,
  LayoutProposal,
  ScenePrimitive,
} from '@retikz/core';
import { ChildSchema, CompositeBaseSchema, defineComposite, LayoutChildProbeKind } from '@retikz/core';
import { pathClipDefinition } from '@retikz/extension';
import { createFlexLayout, flexLayoutDefinition, gridLayoutDefinition } from '@retikz/layout';
import { describe, expect, it } from 'vitest';
import { literal } from 'zod';

import {
  blockFieldShape,
  blockDefinitions,
  block,
  blockContent,
  blockFooter,
  blockField,
  blockHeader,
  blockSection,
  blockMethodSection,
  blockConstructorSection,
  blockTitle,
  blockDescription,
} from '../../src/block';
import { createSurface, surfaceDefinition } from '../../src/presentation';
import { fullScopeProps } from '../composites/presentation/scope-props';
import { compileTestResult } from '../helpers/compilation';
import { sceneNodeBounds, sceneNodes } from '../helpers/scene-geometry';

/** 以明确尺寸的普通 Node 验证布局，不引入实体或私有布局协议 */
const node = (id: string, width = 20, height = 10): IRNode => ({
  type: 'node',
  id,
  style: { fill: '#eee', stroke: 'none' },
  layout: { minimumSize: { width, height }, padding: 0, margin: 0 },
});

/** 通过公开 child probe 观察整个组合的 allocation 与 Scene */
const compile = (
  child: IRChild,
  proposal: LayoutProposal = {
    x: { kind: 'intrinsic', mode: 'natural' },
    y: { kind: 'intrinsic', mode: 'natural' },
  },
  additionalDefinitions: Array<AnyCompositeDefinition> = [],
) => {
  let observed: LayoutChildResult | undefined;
  const warnings: Array<CompileWarning> = [];
  const harness = defineComposite({
    namespace: 'block-test',
    type: 'harness',
    schema: CompositeBaseSchema.extend({
      namespace: literal('block-test'),
      type: literal('harness'),
      child: ChildSchema,
    }),
    compile: (source, context) => {
      const probe = context.layoutChild(source.child, proposal);
      if (probe.kind === LayoutChildProbeKind.Failed) return context.raise(probe.failure);
      observed = probe.result;
      return { children: [context.replay(probe.result)] };
    },
  });
  const output = compileTestResult(
    { type: 'scene', version: 1, children: [{ namespace: 'block-test', type: 'harness', child }] },
    {
      composites: [
        harness,
        ...blockDefinitions,
        surfaceDefinition,
        flexLayoutDefinition,
        gridLayoutDefinition,
        ...additionalDefinitions,
      ],
      shapes: [blockFieldShape],
      clips: [pathClipDefinition],
      padding: 0,
      onWarn: warning => warnings.push(warning),
    },
  );
  if (observed === undefined) throw new Error('Expected a successful Block layout probe');
  return { observed, output, warnings };
};

/** 找到 authored Node 的公开空间结果 */
const bounds = (result: ReturnType<typeof compile>, id: string) => sceneNodeBounds(result.output.scene, id);

/** 读取真实 Scene group，检查 Scope 属性落点 */
const groups = (primitives: ReadonlyArray<ScenePrimitive>): Array<GroupPrimitive> =>
  primitives.flatMap(primitive => (primitive.type === 'group' ? [primitive, ...groups(primitive.children)] : []));

describe('Block 内部结构编译', () => {
  it.each(['x', 'y', 'both'] as const)('传递 %s 尺寸查询时不为后代请求完整布局', axis => {
    const evaluations: Array<string> = [];
    const measured = defineComposite({
      namespace: 'test',
      type: 'measured',
      schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('measured') }),
      compile: (_source, context) => {
        const request = context.evaluation;
        evaluations.push(request.kind);
        if (request.kind === 'layout') throw new Error('unexpected full layout during measurement');
        const contribution =
          request.axis === 'x'
            ? { axis: request.axis, width: 16 }
            : request.axis === 'y'
              ? { axis: request.axis, height: 12 }
              : { axis: request.axis, width: 16, height: 12 };
        return { kind: 'contribution', contribution };
      },
    });
    const drawing = blockContent({ padding: 4, children: [{ namespace: 'test', type: 'measured' }] });
    const measuring = defineComposite({
      namespace: 'test',
      type: 'measure',
      schema: CompositeBaseSchema.extend({ namespace: literal('test'), type: literal('measure') }),
      compile: (_source, context) => {
        const probe = context.measureChild(drawing, context.proposal, axis);
        if (probe.kind === 'failed') return context.raise(probe.failure);
        const size = probe.result;
        expect(size.axis).toBe(axis);
        if ('width' in size) expect(size.width).toBe(24);
        if ('height' in size) expect(size.height).toBe(20);
        return { children: [] };
      },
    });
    compile({ namespace: 'test', type: 'measure' }, undefined, [measuring, measured]);
    expect(evaluations).toContain('contribution');
  });

  it('按内容确定尺寸，padding 只消费一次且没有旧最小宽度', () => {
    const result = compile(block({ id: 'block', padding: 5, children: [node('child')] }));
    expect(result.observed.slotSize).toEqual({ width: 30, height: 20 });
    expect(bounds(result, 'child')).toMatchObject({ x: 5, y: 5, width: 20, height: 10 });
  });

  it('固定尺寸包含 padding，根 transform 与 meta 仅落一次', () => {
    const result = compile(
      block({
        id: 'block',
        padding: 5,
        size: { x: { kind: 'fixed', value: 100 }, y: { kind: 'fixed', value: 50 } },
        transforms: [{ kind: 'translate', x: 7, y: 11 }],
        meta: { owner: 'entity' },
        children: [node('child')],
      }),
    );
    expect(result.observed.slotSize).toEqual({ width: 100, height: 50 });
    const roots = groups(result.output.scene.primitives).filter(group => group.id === 'block');
    expect(roots).toHaveLength(1);
    expect(roots[0]).toMatchObject({ meta: { owner: 'entity' }, transforms: [{ kind: 'translate', x: 7, y: 11 }] });
    expect(result.output.scene.layout).toMatchObject({ x: 7, y: 11, width: 100, height: 50 });
  });

  it('fill 使用父级有限尺寸，缺少有限 proposal 时保留下层失败', () => {
    const child = blockContent({ padding: 5, size: { x: { kind: 'fill' } }, children: [node('child')] });
    expect(
      compile(child, { x: { kind: 'exact', value: 80 }, y: { kind: 'intrinsic', mode: 'natural' } }).observed.slotSize,
    ).toEqual({ width: 80, height: 20 });
    expect(() => compile(child)).toThrow(/fill/i);
  });

  it('开放树保留区域重复、嵌套及 authored 顺序', () => {
    const result = compile(
      block({
        children: [
          blockFooter({ padding: 0, children: [node('first')] }),
          blockContent({ padding: 0, children: [blockSection({ children: [node('second')] })] }),
          blockFooter({ padding: 0, children: [node('third')] }),
        ],
      }),
    );
    expect(result.observed.slotSize).toEqual({ width: 20, height: 30 });
    expect(['first', 'second', 'third'].map(id => bounds(result, id).y)).toEqual([0, 10, 20]);
  });

  it('已注册的任意扩展 child 使用相同 Core 编译路径', () => {
    const annotation = defineComposite({
      namespace: 'third',
      type: 'annotation',
      schema: CompositeBaseSchema.extend({ namespace: literal('third'), type: literal('annotation') }),
      compile: () => ({ children: [node('annotation', 25, 12)] }),
    });
    const result = compile(blockContent({ children: [{ namespace: 'third', type: 'annotation' }] }), undefined, [
      annotation,
    ]);
    expect(result.observed.slotSize).toEqual({ width: 49, height: 30 });
    expect(bounds(result, 'annotation')).toEqual({ x: 12, y: 6, width: 25, height: 12 });
  });

  it.each([
    ['Header', blockHeader, 44, 28],
    ['Content', blockContent, 44, 28],
    ['Footer', blockFooter, 44, 34],
    ['Section', blockSection, 20, 10],
  ] as const)('%s 可独立组合并应用自身默认 padding', (_name, composeRegion, width, height) => {
    expect(compile(composeRegion({ children: [node('child')] })).observed.slotSize).toEqual({ width, height });
  });

  it('显式零间距/内边距/圆角和 none 边框覆盖默认', () => {
    const result = compile(
      blockContent({
        padding: 0,
        gap: 0,
        cornerRadius: 0,
        border: { stroke: 'none' },
        children: [node('a'), node('b')],
      }),
    );
    expect(result.observed.slotSize).toEqual({ width: 20, height: 20 });
    expect(bounds(result, 'b').y).toBe(10);
  });

  it('Header 主体增长，suffix 保持自然宽度', () => {
    const result = compile(
      blockHeader({
        padding: 0,
        size: { x: { kind: 'fixed', value: 100 } },
        children: [node('main')],
        suffix: node('suffix', 10, 6),
      }),
    );
    expect(result.observed.slotSize).toEqual({ width: 100, height: 10 });
    expect(bounds(result, 'suffix')).toMatchObject({ x: 90, y: 0, width: 10, height: 6 });
  });

  it('Header 空槽不产生间距，主体 contentGap 只作用于主体', () => {
    const suffixOnly = compile(blockHeader({ padding: 0, children: [], suffix: node('suffix') }));
    expect(suffixOnly.observed.slotSize).toEqual({ width: 20, height: 10 });
    expect(bounds(suffixOnly, 'suffix').x).toBe(0);
    const mainOnly = compile(blockHeader({ padding: 0, children: [node('a'), node('b')] }));
    expect(mainOnly.observed.slotSize).toEqual({ width: 20, height: 24 });
    expect(bounds(mainOnly, 'b').y).toBe(14);
  });

  it('按比例分配去除间距后的空间，省略标签则独占一列', () => {
    const size = { x: { kind: 'fixed' as const, value: 248 } };
    const value = { id: 'value', text: 'v' };
    for (const label of ['', { text: 'Name', style: { font: { weight: 600 } } }]) {
      expect(bounds(compile(blockField({ label, value, size })), 'value').x).toBeCloseTo(88);
    }
    expect(bounds(compile(blockField({ value, size })), 'value').x).toBeCloseTo(0);
    const group = compile(
      blockSection({
        size,
        columnRatio: [1, 1],
        children: [
          blockField({ label: 'A', value }),
          blockField({ label: 'B', value: { id: 'override', text: 'v' }, columnRatio: [3, 1] }),
          blockSection({ children: [blockField({ label: 'C', value: { id: 'nested', text: 'v' } })] }),
        ],
      }),
    );
    expect(bounds(group, 'value').x).toBeCloseTo(128);
    expect(bounds(group, 'override').x).toBeCloseTo(188);
    expect(bounds(group, 'nested').x).toBeCloseTo(88);
    expect(compile(blockField({ value })).observed.slotSize.width).toBeGreaterThan(0);
  });

  it('Footer 使用 row/end，自然参与根布局而不贴底', () => {
    const result = compile(
      block({
        size: { x: { kind: 'fixed', value: 100 }, y: { kind: 'fixed', value: 80 } },
        children: [node('content'), blockFooter({ padding: 0, children: [node('left', 10), node('right', 10)] })],
      }),
    );
    expect(bounds(result, 'left')).toMatchObject({ x: 72, y: 10 });
    expect(bounds(result, 'right')).toMatchObject({ x: 90, y: 10 });
  });

  it('空区域保留确定尺寸、padding 和根身份', () => {
    const result = compile(blockHeader({ id: 'empty', size: { x: { kind: 'fixed', value: 60 } }, children: [] }));
    expect(result.observed.slotSize).toEqual({ width: 60, height: 18 });
    expect(groups(result.output.scene.primitives).filter(group => group.id === 'empty')).toHaveLength(1);
  });

  it('完整 Scope 与手写 Surface/Flex 结果等价，保留公开下层产物', () => {
    const children = [blockTitle({ id: 'title', text: 'Title', meta: { authored: true } })];
    const result = compile(blockContent({ ...fullScopeProps, padding: 0, gap: 0, children }));
    const ordinary = compile(
      createSurface({
        ...fullScopeProps,
        namespace: 'standard',
        type: 'surface',
        padding: 0,
        child: createFlexLayout({
          direction: 'column',
          gap: 0,
          children: children.map(child => ({ kind: 'flex', child })),
        }),
      }),
    );
    expect(result.output.scene.layout).toEqual(ordinary.output.scene.layout);
    expect(bounds(result, 'title')).toEqual(bounds(ordinary, 'title'));
    expect(groups(result.output.scene.primitives).find(group => group.id === fullScopeProps.id)).toMatchObject({
      meta: fullScopeProps.meta,
      transforms: expect.arrayContaining(fullScopeProps.transforms),
    });
    expect(result.output.artifacts.map(entry => entry.value)).toEqual(
      ordinary.output.artifacts.map(entry => entry.value),
    );
    expect(result.output.artifacts.length > 0).toBe(true);
    expect(sceneNodes(result.output.scene).filter(entry => entry.id === 'title')).toHaveLength(1);
  });

  it('Surface 保持背景/内容/边框隔离与双层裁剪，不改变 allocation', () => {
    const result = compile(
      block({
        id: 'clipped',
        size: { x: { kind: 'fixed', value: 40 }, y: { kind: 'fixed', value: 30 } },
        background: { fill: '#fff' },
        border: { stroke: '#000', strokeWidth: 2 },
        overflow: 'clip',
        cornerRadius: 4,
        clip: { kind: 'rect', params: { x: 1, y: 1, width: 20, height: 20 } },
        children: [{ ...node('child'), zIndex: 99, style: { fill: '#f00', stroke: 'none' } }],
      }),
    );
    const root = groups(result.output.scene.primitives).find(group => group.id === 'clipped');
    expect(root?.children.map(child => child.type)).toEqual(['path', 'group', 'path']);
    const content = root?.children[1];
    expect(content?.type).toBe('group');
    if (content?.type === 'group') {
      expect(content.clipRef).toBeDefined();
      expect(content.clipRef).not.toBe(root?.clipRef);
    }
    expect(root?.clipRef).toBeDefined();
    expect(result.output.scene.resources.clips).toHaveLength(2);
    expect(result.observed.allocationBounds).toEqual({ x: 0, y: 0, width: 40, height: 30 });
  });

  it('默认外框保留低透明度边框，显式 border 按复合字段替换', () => {
    const pathsOf = (primitives: ReadonlyArray<ScenePrimitive>): Array<ScenePrimitive> =>
      primitives.flatMap(primitive =>
        primitive.type === 'group' ? pathsOf(primitive.children) : primitive.type === 'path' ? [primitive] : [],
      );
    const defaults = pathsOf(compile(block({ children: [node('child')] })).output.scene.primitives);
    expect(defaults).toHaveLength(1);
    expect(defaults[0]).toMatchObject({ strokeOpacity: 0.2, strokeWidth: 1, fill: 'none' });
    const replacement = pathsOf(
      compile(block({ border: { stroke: '#000' }, children: [node('child')] })).output.scene.primitives,
    );
    expect(replacement[0]).toMatchObject({ stroke: '#000' });
    expect(replacement[0]).not.toHaveProperty('strokeOpacity');
  });

  it('显式局部 namespace 隔离同名 child，不产生内部公共身份', () => {
    const result = compile(
      block({
        id: 'root',
        children: [
          blockContent({ id: 'a', localNamespace: true, children: [node('member')] }),
          blockContent({ id: 'b', localNamespace: true, children: [node('member')] }),
        ],
      }),
    );
    expect(result.warnings).toEqual([]);
    expect(
      groups(result.output.scene.primitives)
        .map(group => group.id)
        .filter(id => id && ['root', 'a', 'b'].includes(id)),
    ).toEqual(['root', 'a', 'b']);
  });

  it('padding 无法容纳时保留下层失败，不改成 content fallback', () => {
    expect(() =>
      compile(blockContent({ padding: 12, size: { x: { kind: 'fixed', value: 10 } }, children: [node('child')] })),
    ).toThrow(/padding|minimum|fit/i);
  });

  it('省略与可选 undefined 等价，生成的下层 IR 可直接消费', () => {
    const title = blockTitle({
      text: 'Title',
      id: undefined,
      style: { font: { size: undefined } },
      layout: { padding: undefined },
    });
    expect(compile(blockContent({ padding: undefined, size: undefined, children: [title] })).output).toEqual(
      compile(blockContent({ children: [blockTitle({ text: 'Title' })] })).output,
    );
  });

  it('生成的合法 child JSON 往返等价，编译不修改输入', () => {
    const options = { padding: 0, children: [blockTitle({ text: 'Title' })] };
    const before = JSON.stringify(options);
    const child = blockContent(options);
    expect(compile(JSON.parse(JSON.stringify(child))).output).toEqual(compile(child).output);
    expect(JSON.stringify(options)).toBe(before);
  });

  it('普通 Node 承担标题/说明的测量，字体覆盖逐字段保留', () => {
    const title = blockTitle({ id: 'title', text: 'Title', style: { font: { family: 'serif', size: 20 } } });
    const description = blockDescription({ text: 'Description' });
    expect(title).toMatchObject({ type: 'blockTitle', style: { font: { family: 'serif', size: 20 } } });
    const ordinary: IRNode = {
      type: 'node',
      id: 'title',
      text: 'Title',
      style: { fill: 'none', stroke: 'none', font: { size: 20, weight: 600, family: 'serif' } },
      layout: {
        padding: 0,
        margin: 0,
        minimumSize: 0,
        textAlign: 'start',
        textWrap: 'nowrap',
        textOverflow: { mode: 'ellipsis', maxLines: 1 },
      },
    };
    expect(compile(title).output.scene).toEqual(compile(ordinary).output.scene);
    expect(description).toMatchObject({ type: 'blockDescription', text: 'Description' });
  });

  it('布局 refinement、缺失 child provider 和重复身份保持真实诊断', () => {
    expect(() => compile(blockContent({ alignItems: 'first-baseline', children: [node('child')] }))).toThrow(
      /baseline/i,
    );
    expect(() => compile(block({ children: [{ namespace: 'missing', type: 'child' }] }))).toThrow(/missing/i);
    expect(compile(block({ children: [node('duplicate'), node('duplicate')] })).warnings).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'DUPLICATE_NODE_ID' })]),
    );
  });

  it('Section footnote 在末尾渲染为 12px 灰色附注', () => {
    const plain = compile(blockSection({ title: 'Body', children: [blockField({ value: 'step 1' })] }));
    const withFootnote = compile(
      blockSection({
        title: 'Body',
        children: [blockField({ value: 'step 1' })],
        footnote: 'Note: helper',
      }),
    );
    const texts = (primitives: ReadonlyArray<ScenePrimitive>): Array<Extract<ScenePrimitive, { type: 'text' }>> =>
      primitives.flatMap(primitive =>
        primitive.type === 'text' ? [primitive] : primitive.type === 'group' ? texts(primitive.children) : [],
      );
    const allTexts = texts(withFootnote.output.scene.primitives);
    const footnoteText = allTexts.find(item => item.lines.some(line => line.text === 'Note: helper'));
    expect(footnoteText).toBeDefined();
    expect(footnoteText!.fill).toBe('gray');
    expect(footnoteText!.fontSize).toBe(12);
    expect(allTexts.at(-1)).toBe(footnoteText);
    expect(withFootnote.observed.slotSize.height).toBeGreaterThan(plain.observed.slotSize.height);
  });

  it('BlockSection fieldDirection 与 BlockField direction 支持上下/左右布局，方法与构造预设默认上下', () => {
    const size = { x: { kind: 'fixed' as const, value: 248 } };
    const stacked = compile(
      blockSection({
        size,
        fieldDirection: 'column',
        children: [
          blockField({
            label: { id: 'lbl', text: 'toLocal' },
            value: { id: 'val', text: '(world: IRPosition) => IRPosition' },
          }),
          blockField({ label: 'row', value: { id: 'rowVal', text: 'v' }, direction: 'row' }),
          blockSection({
            children: [blockField({ label: 'nested', value: { id: 'nestedVal', text: 'v' } })],
          }),
        ],
      }),
    );
    expect(bounds(stacked, 'val').x).toBeCloseTo(bounds(stacked, 'lbl').x);
    expect(bounds(stacked, 'val').y).toBeGreaterThan(bounds(stacked, 'lbl').y);
    expect(bounds(stacked, 'rowVal').x).toBeCloseTo(88);
    expect(bounds(stacked, 'nestedVal').x).toBeCloseTo(88);

    const method = compile(
      blockMethodSection({
        size,
        children: [blockField({ label: { id: 'mLbl', text: 'fn' }, value: { id: 'mVal', text: '() => void' } })],
      }),
    );
    expect(bounds(method, 'mVal').x).toBeCloseTo(bounds(method, 'mLbl').x);
    expect(bounds(method, 'mVal').y).toBeGreaterThan(bounds(method, 'mLbl').y);

    const ctor = compile(
      blockConstructorSection({
        size,
        children: [blockField({ label: { id: 'cLbl', text: 'constructor' }, value: { id: 'cVal', text: '()' } })],
      }),
    );
    expect(bounds(ctor, 'cVal').x).toBeCloseTo(bounds(ctor, 'cLbl').x);
    expect(bounds(ctor, 'cVal').y).toBeGreaterThan(bounds(ctor, 'cLbl').y);

    const rowGapSection = compile(blockSection({ children: [node('a'), node('b')] }));
    const colGapSection = compile(blockSection({ fieldDirection: 'column', children: [node('a'), node('b')] }));
    const customGapSection = compile(
      blockSection({ fieldDirection: 'column', gap: 10, children: [node('a'), node('b')] }),
    );
    expect(bounds(rowGapSection, 'b').y - (bounds(rowGapSection, 'a').y + bounds(rowGapSection, 'a').height)).toBe(4);
    expect(bounds(colGapSection, 'b').y - (bounds(colGapSection, 'a').y + bounds(colGapSection, 'a').height)).toBe(6);
    expect(
      bounds(customGapSection, 'b').y - (bounds(customGapSection, 'a').y + bounds(customGapSection, 'a').height),
    ).toBe(10);
  });

  it('description 左对齐换行，title 与 note 默认单行省略', () => {
    const texts = (primitives: ReadonlyArray<ScenePrimitive>): Array<Extract<ScenePrimitive, { type: 'text' }>> =>
      primitives.flatMap(primitive =>
        primitive.type === 'text' ? [primitive] : primitive.type === 'group' ? texts(primitive.children) : [],
      );
    const result = compile(
      block({
        size: { x: { kind: 'fixed', value: 180 } },
        note: 'extends VeryLongBaseClassName',
        children: [
          blockHeader({
            children: [
              blockTitle({ id: 'title', text: 'VeryLongBlockTitleIdentifier' }),
              blockDescription({
                id: 'desc',
                text: '补全默认值、折入缩放并绑定形状与连接面，并在固定宽度卡片中自动折行且保持首部对齐',
              }),
            ],
          }),
        ],
      }),
    );
    const allTexts = texts(result.output.scene.primitives);
    const titleText = allTexts.find(item => item.fontWeight === 600);
    const noteText = allTexts.find(item => item.fill === 'gray');
    const descText = allTexts.find(item => item.opacity === 0.7);
    expect(titleText).toBeDefined();
    expect(titleText!.align).toBe('start');
    expect(titleText!.lines).toHaveLength(1);
    expect(titleText!.lines[0].text.endsWith('…')).toBe(true);
    expect(noteText).toBeDefined();
    expect(noteText!.align).toBe('start');
    expect(noteText!.lines).toHaveLength(1);
    expect(noteText!.lines[0].text.endsWith('…')).toBe(true);
    expect(descText).toBeDefined();
    expect(descText!.align).toBe('start');
    expect(descText!.lines.length).toBeGreaterThan(1);
    expect(result.observed.slotSize.width).toBe(180);
  });

  it('双列 row 字段固定宽度下严格按比例省略并保留 gap，无固定宽度时不误截断；column 与无 label 保持左对齐换行', () => {
    const boundaryType = 'CanonicalNodeBoundaryConfiguration';
    const texts = (primitives: ReadonlyArray<ScenePrimitive>): Array<Extract<ScenePrimitive, { type: 'text' }>> =>
      primitives.flatMap(primitive =>
        primitive.type === 'text' ? [primitive] : primitive.type === 'group' ? texts(primitive.children) : [],
      );
    const fixed = compile(
      block({
        size: { x: { kind: 'fixed', value: 270 } },
        children: [
          blockContent({
            children: [
              blockSection({
                title: 'Attributes',
                children: [
                  blockField({ label: { id: 'lbl1', text: 'mode' }, value: { id: 'val1', text: 'ThemeMode' } }),
                  blockField({
                    label: { id: 'lbl2', text: 'boundaryRegistry' },
                    value: { id: 'val2', text: boundaryType },
                  }),
                ],
              }),
              blockSection({
                title: 'Body',
                children: [
                  blockField({
                    value: { id: 'bodyVal', text: 'mergeNodeStyle resolve padding margin and bind boundary shape' },
                  }),
                ],
              }),
              blockMethodSection({
                children: [
                  blockField({
                    label: { id: 'colLbl', text: 'resolveNodeWithLongName' },
                    value: {
                      id: 'colVal',
                      text: '(source: IRNode, context: NodeResolveContext) => CanonicalNode',
                    },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    );
    // 270 - content(24) - section(16) = 230；扣除 gap(8) 得 222，1:2 比例下值列固定从 20 + 74 + 8 = 102 开始
    expect(bounds(fixed, 'val1').x).toBeCloseTo(bounds(fixed, 'val2').x);
    expect(bounds(fixed, 'val2').x - (bounds(fixed, 'lbl2').x + bounds(fixed, 'lbl2').width)).toBeGreaterThanOrEqual(8);
    expect(bounds(fixed, 'val2').x + bounds(fixed, 'val2').width).toBeLessThanOrEqual(250);

    const fixedTexts = texts(fixed.output.scene.primitives);
    const truncatedLabel = fixedTexts.find(item => item.lines[0].text.startsWith('boundary'));
    const truncatedValue = fixedTexts.find(item => item.lines[0].text.startsWith('Canonical'));
    const wrappedBody = fixedTexts.find(item => item.lines[0].text.startsWith('mergeNodeStyle'));
    const wrappedMethodSig = fixedTexts.find(item => item.lines[0].text.startsWith('(source:'));
    expect(truncatedLabel?.lines).toHaveLength(1);
    expect(truncatedLabel?.lines[0].text.endsWith('…')).toBe(true);
    expect(truncatedValue?.lines).toHaveLength(1);
    expect(truncatedValue?.lines[0].text.endsWith('…')).toBe(true);
    expect(wrappedBody?.align).toBe('start');
    expect(wrappedBody!.lines.length).toBeGreaterThan(1);
    expect(wrappedMethodSig?.align).toBe('start');
    expect(wrappedMethodSig!.lines.length).toBeGreaterThan(1);

    // 未指定固定宽度时，双列 row 字段按比例撑开且完整展示，不触发误截断
    const autoSized = compile(
      block({
        children: [
          blockContent({
            children: [
              blockSection({
                title: 'Attributes',
                children: [
                  blockField({ label: 'boundaryRegistry', value: 'id' }),
                  blockField({ label: 'mode', value: boundaryType }),
                ],
              }),
            ],
          }),
        ],
      }),
    );
    const autoTexts = texts(autoSized.output.scene.primitives).flatMap(item => item.lines.map(line => line.text));
    expect(autoTexts).toContain('boundaryRegistry');
    expect(autoTexts).toContain(boundaryType);
  });
});
