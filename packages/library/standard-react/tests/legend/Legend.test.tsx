import { convertReactToInputScene, Layout, Node, Path, Step } from '@retikz/react';
import {
  createLegend,
  createFrame,
  frameDefinition,
  frameProvider,
  LegendContentKind,
  legendDefinition,
  legendProvider,
  LegendSchema,
} from '@retikz/standard/presentation';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import { compileToScene, normalizeScene } from '@retikz/vanilla';
import type { ReactNode } from 'react';
import { forwardRef, Fragment, memo } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { LegendItemsFormProps, LegendProps, LegendRampFormProps } from '../../src/presentation';
import { Legend, LegendItem, LegendRamp, LegendTick, LegendTitle } from '../../src/presentation';

const itemSample = (
  <Path style={{ stroke: 'currentColor', strokeWidth: 2 }}>
    <Step kind="move" to={[0, 0]} />
    <Step kind="line" to={[24, 0]} />
  </Path>
);

const itemLabel = <Node position={[0, 0]} text="Active" />;

/** 以 React 真实 authoring 路径归一化一个 Legend */
const contribute = ({ children, ...props }: LegendProps) => {
  const input = convertReactToInputScene(<Legend {...props}>{children}</Legend>);
  const normalized = normalizeScene(input);

  return {
    node: normalized.ir.children[0],
    providerDependencies: normalized.contributions[0],
  };
};

describe('<Legend>', () => {
  it('JSX 两个槽位经 Vanilla traversal 与最终编译保留独立实例输入', () => {
    const definition: typeof frameDefinition = {
      ...frameDefinition,
      compile: (_source, context) => ({ children: [{ type: 'node', text: String(context.runtimeInput) }] }),
    };
    const provider: typeof frameProvider = { ...frameProvider, makeDefinition: () => definition };
    const adapter: InputEmbedAdapter<{ value: string }> = {
      kind: 'fixture.prepared',
      lower: props => ({
        node: createFrame({ children: [{ type: 'node', text: 'fixture' }] }),
        providerDependencies: { roots: [provider.key], providers: [provider] },
        runtimeInputs: [{ path: [], input: props.value }],
      }),
    };
    const Prepared = Object.assign((_props: { value: string }) => null, {
      isTier2Embeddable: true,
      inputEmbedAdapter: adapter,
    });
    const input = convertReactToInputScene(
      <Legend kind="items">
        <LegendItem itemKey="pair" sample={<Prepared value="sample-instance" />}>
          <Prepared value="label-instance" />
        </LegendItem>
      </Legend>,
    );
    const scene = compileToScene(input).scene;
    expect(JSON.stringify(scene)).toContain('sample-instance');
    expect(JSON.stringify(scene)).toContain('label-instance');
  });

  it('通过两种形式转发编写的根 Scope 身份和元数据', () => {
    const contribution = contribute({
      kind: LegendContentKind.Items,
      id: 'authored-legend',
      meta: { source: 'react' },
      children: <LegendItem itemKey="active" sample={itemSample} />,
    });

    expect(contribution.node).toMatchObject({ id: 'authored-legend', meta: { source: 'react' } });
  });

  it('导出具有所需标记 props 的显式项目和坡道形式', () => {
    expect(Legend).toBeTypeOf('function');
    expect(LegendTitle).toBeTypeOf('function');
    expect(LegendItem).toBeTypeOf('function');
    expect(LegendRamp).toBeTypeOf('function');
    expect(LegendTick).toBeTypeOf('function');
  });

  it('将项目和坡道标记树转换为规范的 Legend IR', () => {
    const itemsProps = {
      kind: LegendContentKind.Items,
      contentAlign: 'end' as const,
      gap: { row: 6, column: 5 },
      children: (
        <>
          <LegendTitle>
            <Node position={[0, 0]} text="Status" />
          </LegendTitle>
          <LegendItem itemKey="active" sample={itemSample}>
            {itemLabel}
          </LegendItem>
        </>
      ),
    } satisfies LegendItemsFormProps;
    const rampProps = {
      kind: LegendContentKind.Ramp,
      direction: 'horizontal',
      children: (
        <>
          <LegendRamp>
            <Path style={{ stroke: '#777', strokeWidth: 8 }}>
              <Step kind="move" to={[0, 0]} />
              <Step kind="line" to={[80, 0]} />
            </Path>
          </LegendRamp>
          <LegendTick tickKey="low" offset={0}>
            <Node position={[0, 0]} text="Low" />
          </LegendTick>
          <LegendTick tickKey="high" offset={1}>
            <Node position={[0, 0]} text="High" />
          </LegendTick>
        </>
      ),
    } satisfies LegendRampFormProps;

    expect(contribute(itemsProps).node).toEqual(
      createLegend({
        title: { type: 'node', position: [0, 0], text: 'Status' },
        contentAlign: 'end',
        content: {
          kind: LegendContentKind.Items,
          gap: { row: 6, column: 5 },
          items: [
            {
              key: 'active',
              sample: {
                type: 'path',
                children: [
                  { type: 'step', kind: 'move', to: [0, 0] },
                  { type: 'step', kind: 'line', to: [24, 0] },
                ],
                style: { stroke: 'currentColor', strokeWidth: 2 },
              },
              label: { type: 'node', position: [0, 0], text: 'Active' },
            },
          ],
        },
      }),
    );
    expect(contribute(rampProps).node).toEqual(
      createLegend({
        content: {
          kind: LegendContentKind.Ramp,
          direction: 'horizontal',
          sample: {
            type: 'path',
            children: [
              { type: 'step', kind: 'move', to: [0, 0] },
              { type: 'step', kind: 'line', to: [80, 0] },
            ],
            style: { stroke: '#777', strokeWidth: 8 },
          },
          ticks: [
            { key: 'low', offset: 0, label: { type: 'node', position: [0, 0], text: 'Low' } },
            { key: 'high', offset: 1, label: { type: 'node', position: [0, 0], text: 'High' } },
          ],
        },
      }),
    );
    expect(contribute(itemsProps).providerDependencies).toEqual({
      roots: [legendProvider.key],
      providers: [legendProvider],
    });
    expect(contribute(rampProps).providerDependencies.providers[0]).toBe(legendProvider);
    expect(legendProvider.makeDefinition([])).toBe(legendDefinition);
  });

  it('通过数组和片段保留编写的标记顺序', () => {
    const conditional = false;
    const contribution = contribute({
      kind: LegendContentKind.Items,
      children: [
        null,
        undefined,
        conditional,
        <Fragment key="items">
          <LegendItem key="first" itemKey="first" sample={<Node position={[0, 0]} text="1" />} />
          {[<LegendItem key="second" itemKey="second" sample={<Node position={[0, 0]} text="2" />} />]}
        </Fragment>,
      ],
    });

    expect(contribution.node).toMatchObject({
      content: {
        kind: LegendContentKind.Items,
        items: [
          { key: 'first', sample: { type: 'node', text: '1' } },
          { key: 'second', sample: { type: 'node', text: '2' } },
        ],
      },
    });
  });

  it('通过 Standard schema 接受空项并拒绝无效的斜坡偏移', () => {
    expect(contribute({ kind: LegendContentKind.Items, children: null }).node).toEqual(
      createLegend({ content: { kind: LegendContentKind.Items, items: [] } }),
    );

    const invalidOffsets = [
      { offset: Number.NaN, error: /offset/i },
      { offset: Number.POSITIVE_INFINITY, error: /offset/i },
      { offset: -0.1, error: /offset/i },
      { offset: 1.1, error: /offset/i },
    ];

    for (const { offset, error } of invalidOffsets) {
      expect(() =>
        LegendSchema.parse(
          contribute({
            kind: LegendContentKind.Ramp,
            children: (
              <>
                <LegendRamp>{itemSample}</LegendRamp>
                <LegendTick tickKey="invalid" offset={offset} />
              </>
            ),
          }).node,
        ),
      ).toThrow(error);
    }

    expect(() =>
      LegendSchema.parse(
        contribute({
          kind: LegendContentKind.Ramp,
          children: (
            <>
              <LegendRamp>{itemSample}</LegendRamp>
              <LegendTick tickKey="high" offset={0.8} />
              <LegendTick tickKey="low" offset={0.2} />
            </>
          ),
        }).node,
      ),
    ).toThrow(/offset/i);
  });

  it('拒绝无效标记列表和独立标记', () => {
    const Unknown = () => <LegendItem itemKey="hidden" sample={itemSample} />;
    const MemoizedItem = memo(Unknown);
    const ForwardedItem = forwardRef<never>(() => <LegendItem itemKey="hidden" sample={itemSample} />);
    const invalidChildren: Array<ReactNode> = [
      'label',
      1,
      <div key="dom" />,
      <Unknown key="function" />,
      <MemoizedItem key="memo" />,
      <ForwardedItem key="forward" />,
      <LegendTick key="tick" tickKey="tick" offset={0} />,
    ];

    for (const children of invalidChildren) {
      expect(() => contribute({ kind: LegendContentKind.Items, children })).toThrow(/Legend/i);
    }

    expect(() =>
      contribute({
        kind: LegendContentKind.Items,
        children: (
          <>
            <LegendTitle>{itemLabel}</LegendTitle>
            <LegendTitle>{itemLabel}</LegendTitle>
          </>
        ),
      }),
    ).toThrow(/one LegendTitle/i);
    expect(() =>
      contribute({ kind: LegendContentKind.Ramp, children: <LegendItem itemKey="item" sample={itemSample} /> }),
    ).toThrow(/Legend/i);
    expect(() => contribute({ kind: LegendContentKind.Ramp, children: null })).toThrow(/one LegendRamp/i);
    expect(() =>
      contribute({
        kind: LegendContentKind.Ramp,
        children: (
          <>
            <LegendRamp>{itemSample}</LegendRamp>
            <LegendRamp>{itemSample}</LegendRamp>
          </>
        ),
      }),
    ).toThrow(/one LegendRamp/i);

    expect(() => normalizeScene(convertReactToInputScene(<LegendTitle>{itemLabel}</LegendTitle>))).toThrow(
      /direct child of Legend/i,
    );
    expect(() => normalizeScene(convertReactToInputScene(<LegendItem itemKey="item" sample={itemSample} />))).toThrow(
      /direct child of Legend/i,
    );
    expect(() => normalizeScene(convertReactToInputScene(<LegendRamp>{itemSample}</LegendRamp>))).toThrow(
      /direct child of Legend/i,
    );
    expect(() => normalizeScene(convertReactToInputScene(<LegendTick tickKey="tick" offset={0} />))).toThrow(
      /direct child of Legend/i,
    );
  });

  it('在转换之前拒绝无效的必需和可选槽基数', () => {
    const invalidTitles: Array<ReactNode> = [
      null,
      'Status',
      1,
      <div key="dom" />,
      [itemLabel, <Node key="second" position={[0, 0]} text="Second" />],
      [itemLabel, 'extra'],
    ];

    for (const children of invalidTitles) {
      expect(() =>
        contribute({ kind: LegendContentKind.Items, children: <LegendTitle>{children}</LegendTitle> }),
      ).toThrow(/LegendTitle.*exactly one/i);
    }

    expect(() =>
      contribute({
        kind: LegendContentKind.Items,
        children: <LegendItem itemKey="item" sample={[itemSample, itemLabel]} />,
      }),
    ).toThrow(/LegendItem sample.*exactly one/i);
    expect(() =>
      contribute({
        kind: LegendContentKind.Items,
        children: (
          <LegendItem itemKey="item" sample={itemSample}>
            {itemLabel}
            extra
          </LegendItem>
        ),
      }),
    ).toThrow(/LegendItem label.*at most one/i);
  });

  it('接受独子函数 Sugar，无需重写公共构建器', () => {
    const SampleSugar = () => itemSample;
    const InvalidSugar = () => (
      <>
        {itemSample}
        {itemLabel}
      </>
    );

    expect(
      contribute({
        kind: LegendContentKind.Items,
        children: <LegendItem itemKey="sugar" sample={<SampleSugar />} />,
      }).node,
    ).toMatchObject({
      content: { kind: LegendContentKind.Items, items: [{ key: 'sugar', sample: { type: 'path' } }] },
    });
    expect(() =>
      contribute({
        kind: LegendContentKind.Items,
        children: <LegendItem itemKey="invalid" sample={<InvalidSugar />} />,
      }),
    ).toThrow(/LegendItem sample.*exactly one/i);
  });

  it('在相同的编译环境中呈现与直接规范 IR 相同的静态输出', () => {
    const props = {
      kind: LegendContentKind.Items,
      children: (
        <LegendItem itemKey="active" sample={itemSample}>
          {itemLabel}
        </LegendItem>
      ),
    } satisfies LegendItemsFormProps;
    const direct = contribute(props).node;
    const directOutput = renderToStaticMarkup(
      <Layout
        ir={{ type: 'scene', version: 1, children: [direct] }}
        compile={{ composites: [legendDefinition] }}
        width={200}
        height={120}
      />,
    );
    const reactOutput = renderToStaticMarkup(
      <Layout width={200} height={120}>
        <Legend {...props} />
      </Layout>,
    );

    expect(reactOutput).toBe(directOutput);
  });
});
