import type { IRScene, IRPath } from '@retikz/core';
import { SceneSchema } from '@retikz/core';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import { normalizeScene } from '@retikz/vanilla';
import type { FC, ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { Node, Path, Scope, Step, Text } from '../../../src';
import { Draw, NodeLabel, PathLabel, StepLabel } from '../../../src/components';
import { convertReactToInputScene } from '../../../src/container';
import type { ReactInputEmbedContext } from '../../../src/shared';
import { compileTestResult } from '../../helpers/compilation';

describe('React JSX Input 场景', () => {
  it('JSX 和 Vanilla 归一化都保留可序列化的元素参与策略', () => {
    const source = convertReactToInputScene(
      <Scope pointerEvents="none">
        <Node paintOnly text="guide" />
        <Path paintOnly pointerEvents="none">
          <Step kind="move" to={[0, 0]} />
          <Step kind="line" to={[1, 2]} />
        </Path>
      </Scope>,
    );
    const ir = normalizeScene(source).ir;
    expect(SceneSchema.parse(JSON.parse(JSON.stringify(ir))).children).toMatchObject([
      {
        type: 'scope',
        pointerEvents: 'none',
        children: [
          { type: 'node', paintOnly: true },
          { type: 'path', paintOnly: true, pointerEvents: 'none' },
        ],
      },
    ]);
  });
  it('节点标签按配置、JSX 的顺序追加，标签文字不进入正文', () => {
    const source = convertReactToInputScene(
      <>
        <Node text="body" label={{ text: 'first' }}>
          <>
            <NodeLabel position="left">second</NodeLabel>
            <NodeLabel>second</NodeLabel>
          </>
        </Node>
        <Node>
          A<NodeLabel>L</NodeLabel>B
        </Node>
        <Node>
          <NodeLabel>only label</NodeLabel>
        </Node>
        <Node label={{ text: 'single' }} />
      </>,
    );
    expect(normalizeScene(source).ir.children).toEqual([
      {
        type: 'node',
        text: 'body',
        label: [{ text: 'first' }, { text: 'second', position: 'left' }, { text: 'second' }],
      },
      { type: 'node', text: 'AB', label: { text: 'L' } },
      { type: 'node', label: { text: 'only label' } },
      { type: 'node', label: { text: 'single' } },
    ]);
    expect(() =>
      convertReactToInputScene(
        <Node text="body">
          <Text>second body</Text>
        </Node>,
      ),
    ).toThrow(/正文/);
  });

  it('路径标签不占用步骤序号，且不同于单步标签', () => {
    const { ir } = normalizeScene(
      convertReactToInputScene(
        <>
          <Draw
            way={[
              [0, 0],
              [1, 1],
            ]}
            label={[{ text: 'first' }]}
          >
            <PathLabel sloped>second</PathLabel>
          </Draw>
          <Path>
            <PathLabel>A</PathLabel>
            <Step to="a" />
            <PathLabel>B</PathLabel>
            <Step to="b">
              <StepLabel>C</StepLabel>
            </Step>
          </Path>
          <Path kind="custom">
            <PathLabel>L</PathLabel>
          </Path>
        </>,
      ),
    );
    expect(ir.children[0]).toMatchObject({
      label: [{ text: 'first' }, { sloped: true, text: 'second' }],
      children: [{ kind: 'move' }, { kind: 'line' }],
    });
    expect(ir.children[1]).toMatchObject({
      label: [{ text: 'A' }, { text: 'B' }],
      children: [{ kind: 'move' }, { kind: 'line', label: { text: 'C' } }],
    });
    expect(ir.children[2]).toEqual({ type: 'path', kind: 'custom', label: { text: 'L' } });
    expect(() =>
      convertReactToInputScene(
        <Draw
          way={[
            [0, 0],
            [1, 1],
          ]}
        >
          <Step to="a" />
        </Draw>,
      ),
    ).toThrow(/way 和 Step/);
    expect(() =>
      convertReactToInputScene(
        <Path>
          <PathLabel>L</PathLabel>
        </Path>,
      ),
    ).toThrow(/必须指定/);
  });

  it('只在省略 kind 时按实际步骤顺序补上起点和直线', () => {
    const input = convertReactToInputScene(
      <>
        <Path>
          <>
            <Step to="A" />
          </>
          <Step to="B" />
        </Path>
        <Path>
          <Step kind="line" to="A" />
          <Step to="B" />
        </Path>
      </>,
    );
    expect(normalizeScene(input).ir.children).toMatchObject([
      {
        children: [
          { kind: 'move', to: { id: 'A' } },
          { kind: 'line', to: { id: 'B' } },
        ],
      },
      {
        children: [
          { kind: 'line', to: { id: 'A' } },
          { kind: 'line', to: { id: 'B' } },
        ],
      },
    ]);
  });

  it('JSX 子步骤和 way 两种写法归一为相同的路径', () => {
    const steps = convertReactToInputScene(
      <Path>
        <Step to={[0, 0]} />
        <Step to={[100, 0]} />
      </Path>,
    );
    const shorthand = convertReactToInputScene(
      <Draw
        way={[
          [0, 0],
          [100, 0],
        ]}
      />,
    );
    expect(normalizeScene(shorthand).ir).toEqual(normalizeScene(steps).ir);
  });
  it.each(['->', '<-', '<->'] as const)('Path 与 Draw 的 %s 简写统一由 Vanilla 转换', arrow => {
    const endpoints = arrow === '->' ? { end: {} } : arrow === '<-' ? { start: {} } : { start: {}, end: {} };
    const fromPath = normalizeScene(
      convertReactToInputScene(
        <Path arrow={arrow}>
          <Step kind="move" to={[0, 0]} />
          <Step kind="line" to={[100, 0]} />
        </Path>,
      ),
    ).ir;
    const fromDraw = normalizeScene(
      convertReactToInputScene(
        <Draw
          arrow={arrow}
          way={[
            [0, 0],
            [100, 0],
          ]}
        />,
      ),
    ).ir;
    const explicit = normalizeScene(
      convertReactToInputScene(
        <Draw
          arrow={endpoints}
          way={[
            [0, 0],
            [100, 0],
          ]}
        />,
      ),
    ).ir;
    expect(fromPath).toEqual(explicit);
    expect(fromDraw).toEqual(explicit);
    expect(compileTestResult(fromDraw).scene).toEqual(compileTestResult(explicit).scene);
  });
  it('JSX 节点的多行标签归一后符合 IR schema', () => {
    const text = ['first', { text: 'second', fill: '#ff0000' }];
    const label = { text, textAlign: 'end' as const, lineHeight: 24, maxTextWidth: 30, opacity: 0.5 };
    const input = convertReactToInputScene(<Node label={label} />);
    const ir = normalizeScene(input).ir;
    expect(ir.children[0]).toMatchObject({ label });
    expect(SceneSchema.parse(ir).children[0]).toMatchObject({ label });
  });
  it('JSX 节点归一后保留别名', () => {
    const input = convertReactToInputScene(<Node id="primary" aliasIds={['alternate']} position={[0, 0]} text="A" />);
    const ir = normalizeScene(input).ir;

    expect(ir.children[0]).toMatchObject({ id: 'primary', aliasIds: ['alternate'] });
  });

  it('将 Kernel JSX 收集为 Vanilla Input，并由 Vanilla 解析字符串 target', () => {
    const input = convertReactToInputScene(
      <>
        <Node id="source" position={[0, 0]} />
        <Path id="edge">
          <Step kind="move" to="source.center" />
          <Step kind="line" to="target.bottom" />
        </Path>
      </>,
    );

    expect(input.children).toMatchObject([{ type: 'node' }, { type: 'path' }]);
    expect(normalizeScene(input).ir.children).toMatchObject([
      { type: 'node', id: 'source' },
      {
        type: 'path',
        id: 'edge',
        children: [
          { type: 'step', kind: 'move', to: { id: 'source', anchor: 'center' } },
          { type: 'step', kind: 'line', to: { id: 'target', anchor: 'bottom' } },
        ],
      },
    ]);
  });

  it('Draw 将 way 转成与显式步骤等价的 Path 输入', () => {
    const input = convertReactToInputScene(<Draw way={['source', 'target']} style={{ stroke: '#2563eb' }} />);

    expect(input.children[0]).not.toHaveProperty('way');
    expect(input.children[0]).toHaveProperty('children');
    expect(normalizeScene(input).ir.children).toEqual([
      {
        type: 'path',
        children: [
          { type: 'step', kind: 'move', to: { id: 'source' } },
          { type: 'step', kind: 'line', to: { id: 'target' } },
        ],
        style: { stroke: '#2563eb' },
      },
    ]);
  });

  it('把 Path 的 arrowPlacement 原样交给 Vanilla 并生成端点重叠 IR', () => {
    const props = {
      arrow: { end: { endpointOverlap: 0.5 } },
    };
    const input = convertReactToInputScene(
      <Path {...props}>
        <Step kind="move" to={[0, 0]} />
        <Step kind="line" to={[20, 0]} />
      </Path>,
    );

    expect(normalizeScene(input).ir.children).toMatchObject([
      {
        type: 'path',
        arrow: { end: { endpointOverlap: 0.5 } },
      },
    ]);
  });

  it('保留 Path 与 Scope 的作者元数据，不写入 IR', () => {
    const scopeAuthoring = Object.freeze({ scope: true });
    const pathAuthoring = Object.freeze({ path: true });
    const input = convertReactToInputScene(
      <Scope authoring={scopeAuthoring}>
        <Path authoring={pathAuthoring}>
          <Step kind="move" to={[0, 0]} />
          <Step kind="line" to={[10, 0]} />
        </Path>
      </Scope>,
    );

    expect(input.children).toMatchObject([
      {
        type: 'scope',
        authoring: scopeAuthoring,
        children: [{ type: 'path', authoring: pathAuthoring }],
      },
    ]);
  });

  it('将 StepLabel interrupt 布尔值透传为经 Core schema 验证的 Vanilla IR', () => {
    const input = convertReactToInputScene(
      <Path>
        <Step kind="move" to={[0, 0]} />
        <Step kind="line" to={[10, 0]}>
          <StepLabel interrupt>force</StepLabel>
        </Step>
        <Step kind="line" to={[20, 0]}>
          <StepLabel interrupt={false}>continuous</StepLabel>
        </Step>
      </Path>,
    );

    expect(SceneSchema.parse(normalizeScene(input).ir).children).toMatchObject([
      {
        type: 'path',
        children: [
          { kind: 'move' },
          { kind: 'line', label: { text: 'force', interrupt: true } },
          { kind: 'line', label: { text: 'continuous', interrupt: false } },
        ],
      },
    ]);
  });

  it('React StepLabel、Vanilla Input 与直接 JSON 编译为同一断线路径 Scene', () => {
    const direct: IRScene = {
      version: 1,
      type: 'scene',
      children: [
        {
          type: 'path',
          id: 'edge',
          label: { text: 'host', sloped: true },
          children: [
            { type: 'step', kind: 'move', to: [0, 0] },
            { type: 'step', kind: 'line', to: [100, 0], label: { text: 'step', sloped: true } },
          ],
          style: { stroke: '#13579b' },
        },
      ],
    };
    const reactInput = convertReactToInputScene(
      <Path id="edge" label={{ text: 'host', sloped: true }} style={{ stroke: '#13579b' }}>
        <Step kind="move" to={[0, 0]} />
        <Step kind="line" to={[100, 0]}>
          <StepLabel sloped>step</StepLabel>
        </Step>
      </Path>,
    );
    const measureText = () => ({ width: 20, height: 10 });
    const jsonScene = compileTestResult(direct, { measureText }).scene;
    const vanillaScene = compileTestResult(normalizeScene({ type: 'scene', children: direct.children }).ir, {
      measureText,
    }).scene;
    const reactScene = compileTestResult(normalizeScene(reactInput).ir, { measureText }).scene;

    expect(vanillaScene).toEqual(jsonScene);
    expect(reactScene).toEqual(jsonScene);
  });
});

it('JSX 作用域归一后保留包络形状和子节点', () => {
  const input = convertReactToInputScene(
    <Scope id="group" boundingShape="circle">
      <Node position={[0, 0]} />
    </Scope>,
  );
  const ir = normalizeScene(input).ir;

  expect(ir.children[0]).toMatchObject({
    id: 'group',
    boundingShape: 'circle',
    children: [{ type: 'node', position: [0, 0] }],
  });
});

it('React 与 Vanilla 保留独立端点箭头和任意位置标记', () => {
  const arrow = { end: { shape: 'circle', endpointOverlap: 0.5 } };
  const marks: NonNullable<IRPath['marks']> = [{ pos: 0, rotate: 45, scale: 2, shape: 'dot', params: { radius: 3 } }];
  const jsx = normalizeScene(
    convertReactToInputScene(
      <Draw
        way={[
          [0, 0],
          [100, 0],
        ]}
        arrow={arrow}
        marks={marks}
      />,
    ),
  ).ir;
  const vanilla = normalizeScene({
    type: 'scene',
    children: [
      {
        type: 'path',
        way: [
          [0, 0],
          [100, 0],
        ],
        arrow,
        marks,
      },
    ],
  }).ir;
  expect(jsx).toEqual(vanilla);
  expect(jsx.children[0]).toMatchObject({ arrow, marks });
});

describe('显式 undefined 与嵌套 Tier 2 闭环', () => {
  it('NodeLabel 与 PathLabel 在收集阶段剥离顶层 undefined 且通过 SceneSchema', () => {
    const input = convertReactToInputScene(
      <>
        <Node id="a" position={[0, 0]}>
          <NodeLabel position={undefined} distance={undefined}>
            node-tag
          </NodeLabel>
        </Node>
        <Path>
          <PathLabel position={undefined} sloped={undefined}>
            path-tag
          </PathLabel>
          <Step kind="move" to={[0, 0]} />
          <Step kind="line" to={[10, 0]} />
        </Path>
      </>,
    );

    const nodeLabel = (input.children[0] as { label?: Record<string, unknown> }).label!;
    const pathLabel = (input.children[1] as { label?: Record<string, unknown> }).label!;
    expect(Object.hasOwn(nodeLabel, 'position')).toBe(false);
    expect(Object.hasOwn(nodeLabel, 'distance')).toBe(false);
    expect(Object.hasOwn(pathLabel, 'position')).toBe(false);
    expect(Object.hasOwn(pathLabel, 'sloped')).toBe(false);

    expect(() => SceneSchema.parse(normalizeScene(input).ir)).not.toThrow();
  });

  it('嵌套 Tier 2 组件保留 createInputEmbedProps 原始入参校验能力，同时归一后剥离 undefined 并通过 SceneSchema', () => {
    const seenHostPropOwnKeys: Array<boolean> = [];
    const childAdapter: InputEmbedAdapter<{ title: string; subtitle?: string; style?: { fill?: string } }> = {
      kind: 'fixture.child',
      lower: props => ({
        node: { namespace: 'fixture', type: 'child', ...props },
        providerDependencies: { roots: [], providers: [] },
      }),
    };
    const ChildBlock = Object.assign(
      (() => null) as FC<{
        title: string;
        subtitle?: string;
        style?: { fill?: string };
        hostOnly?: number;
      }>,
      {
        isTier2Embeddable: true as const,
        inputEmbedAdapter: childAdapter,
        createInputEmbedProps: (props: Readonly<Record<string, unknown>>) => {
          seenHostPropOwnKeys.push(Object.hasOwn(props, 'hostOnly'));
          const { hostOnly: _hostOnly, ...rest } = props;
          void _hostOnly;
          return rest;
        },
      },
    );

    const wrapperAdapter: InputEmbedAdapter<{
      gap?: number;
      children: ReturnType<typeof convertReactToInputScene>['children'];
    }> = {
      kind: 'fixture.wrapper',
      lower: (props, context) => ({
        node: {
          namespace: 'fixture',
          type: 'wrapper',
          gap: props.gap,
          children: context.normalizeChildren!(props.children).children,
        },
        providerDependencies: { roots: [], providers: [] },
      }),
    };
    const Wrapper = Object.assign((() => null) as FC<{ gap?: number; children?: ReactNode }>, {
      isTier2Embeddable: true as const,
      inputEmbedAdapter: wrapperAdapter,
      createInputEmbedProps: (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
        const { children, ...rest } = props as { gap?: number; children?: ReactNode };
        return {
          ...rest,
          children: convertReactToInputScene(children, { embedIdPrefix: `${context.id}:child` }).children,
        };
      },
    });

    const input = convertReactToInputScene(
      <Wrapper gap={undefined}>
        <ChildBlock title="ok" subtitle={undefined} style={{ fill: undefined }} hostOnly={undefined} />
      </Wrapper>,
    );

    // 确认 createInputEmbedProps 仍能观测到显式 undefined 的 own key（保护嵌入式宿主属性 fail-loud 契约）
    expect(seenHostPropOwnKeys).toEqual([true]);

    const ir = normalizeScene(input).ir;
    const wrapperNode = ir.children[0] as Record<string, unknown>;
    const childNode = (wrapperNode.children as Array<Record<string, unknown>>)[0];

    expect(Object.hasOwn(wrapperNode, 'gap')).toBe(false);
    expect(Object.hasOwn(childNode, 'subtitle')).toBe(false);
    expect(Object.hasOwn(childNode.style as Record<string, unknown>, 'fill')).toBe(false);
    expect(() => SceneSchema.parse(ir)).not.toThrow();
  });
});
