import type { IRChild, IRScene } from '@retikz/core';
import {
  BuiltinLayoutAlignmentGuideName,
  ChildSchema,
  CompositeBaseSchema,
  defineComposite,
  LayoutAlignmentGuideDimension,
} from '@retikz/core';
import { describe, expect, it } from 'vitest';
import { literal, number, string } from 'zod';

import type { FlexLayoutCompileArtifact, GridLayoutCompileArtifact, OverlayLayoutCompileArtifact } from '../../src';
import {
  createFlexLayout,
  createGridLayout,
  createOverlayLayout,
  flexLayoutDefinition,
  FlexLayoutDirection,
  FlexLayoutWrap,
  gridLayoutDefinition,
  LayoutAlignment,
  LayoutItemKind,
  LayoutOverflow,
  createLayoutGuides,
  layoutGuides,
  LayoutSizeParticipation,
  overlayLayoutDefinition,
  OverlayPlacementKind,
} from '../../src';
import { sortLayoutSpacing } from '../../src/_layout/artifact';
import { compileTestResult } from '../helpers/compilation';

const ArtifactLeafSchema = CompositeBaseSchema.extend({
  namespace: literal('layout-artifact-test'),
  type: literal('leaf'),
  id: string(),
  width: number().nonnegative(),
  height: number().nonnegative(),
  originX: number().default(0),
  originY: number().default(0),
  firstBaseline: number().optional(),
  lastBaseline: number().optional(),
  visualX: number().optional(),
  visualY: number().optional(),
  visualSize: number().nonnegative().optional(),
});

const ArtifactLeafDefinition = defineComposite({
  namespace: 'layout-artifact-test',
  type: 'leaf',
  schema: ArtifactLeafSchema,
  compile: (node, context) => ({
    allocationBounds: {
      x: node.originX,
      y: node.originY,
      width: node.width,
      height: node.height,
    },
    alignmentGuides: [
      ...(node.firstBaseline === undefined
        ? []
        : [
            {
              name: BuiltinLayoutAlignmentGuideName.FirstBaseline,
              dimension: LayoutAlignmentGuideDimension.Y,
              position: node.firstBaseline,
            } as const,
          ]),
      ...(node.lastBaseline === undefined
        ? []
        : [
            {
              name: BuiltinLayoutAlignmentGuideName.LastBaseline,
              dimension: LayoutAlignmentGuideDimension.Y,
              position: node.lastBaseline,
            } as const,
          ]),
    ],
    children: [
      context.createScope(
        { id: node.id },
        node.visualSize === undefined
          ? []
          : [
              {
                type: 'node',
                id: `${node.id}-visual`,
                position: [node.visualX ?? 0, node.visualY ?? 0],
                layout: { minimumSize: node.visualSize, padding: 0, margin: 0 },
              },
            ],
      ),
    ],
  }),
});

const leaf = (
  id: string,
  width: number,
  height: number,
  origin: Readonly<{ x: number; y: number }> = { x: 0, y: 0 },
  options: Partial<{
    firstBaseline: number;
    lastBaseline: number;
    visualX: number;
    visualY: number;
    visualSize: number;
  }> = {},
): IRChild => ({
  namespace: 'layout-artifact-test',
  type: 'leaf',
  id,
  width,
  height,
  originX: origin.x,
  originY: origin.y,
  ...options,
});

const definitions = [
  flexLayoutDefinition,
  gridLayoutDefinition,
  overlayLayoutDefinition,
  ArtifactLeafDefinition,
] as const;

const compileWithWarnings = (children: IRScene['children']) => {
  const warnings: Array<string> = [];
  const output = compileTestResult(
    { type: 'scene', version: 1, children },
    { composites: definitions, padding: 0, onWarn: warning => warnings.push(warning.code) },
  );

  return { output, warnings };
};

const compile = (children: IRScene['children']) => compileWithWarnings(children).output;

const compositeArtifacts = (output: ReturnType<typeof compile>) => output.artifacts;

describe('布局编译产物', () => {
  it('按轴、物理坐标、种类和稳定生成顺序对间距进行排序', () => {
    const firstDistributed = {
      kind: 'distributed',
      axis: 'x',
      bounds: { x: 0, y: 0, width: 1, height: 2 },
    } as const;
    const secondDistributed = {
      kind: 'distributed',
      axis: 'x',
      bounds: { x: 0, y: 0, width: 2, height: 2 },
    } as const;

    expect(
      sortLayoutSpacing([
        { kind: 'distributed', axis: 'y', bounds: { x: 0, y: 0, width: 2, height: 1 } },
        secondDistributed,
        firstDistributed,
        { kind: 'gap', axis: 'x', bounds: { x: 0, y: 0, width: 1, height: 2 } },
      ]),
    ).toEqual([
      { kind: 'gap', axis: 'x', bounds: { x: 0, y: 0, width: 1, height: 2 } },
      secondDistributed,
      firstDistributed,
      { kind: 'distributed', axis: 'y', bounds: { x: 0, y: 0, width: 2, height: 1 } },
    ]);
  });

  it('返回空默认内容布局的规范零几何图形', () => {
    const output = compile([
      createFlexLayout({}),
      createGridLayout({ columns: [{ kind: 'content', mode: 'natural' }] }),
      createOverlayLayout({}),
    ]);
    const artifacts = compositeArtifacts(output);

    expect(artifacts).toHaveLength(3);

    for (const artifact of artifacts) {
      expect(artifact.value).toMatchObject({
        container: {
          allocationBounds: { x: 0, y: 0, width: 0, height: 0 },
          contentBounds: { x: 0, y: 0, width: 0, height: 0 },
        },
        items: [],
      });
    }
  });

  it('为空布局保留固定分配', () => {
    const output = compile([
      createFlexLayout({ size: { x: { kind: 'fixed', value: 40 }, y: { kind: 'fixed', value: 20 } } }),
      createGridLayout({
        columns: [{ kind: 'fixed', value: 10 }],
        size: { x: { kind: 'fixed', value: 40 }, y: { kind: 'fixed', value: 20 } },
      }),
      createOverlayLayout({ size: { x: { kind: 'fixed', value: 40 }, y: { kind: 'fixed', value: 20 } } }),
    ]);
    const artifacts = compositeArtifacts(output);

    expect(artifacts).toHaveLength(3);

    for (const artifact of artifacts) {
      expect(artifact.value).toMatchObject({
        container: {
          allocationBounds: { x: 0, y: 0, width: 40, height: 20 },
          contentBounds: { x: 0, y: 0, width: 40, height: 20 },
        },
        items: [],
      });
    }
  });

  it('生成确定性有效键，而不与显式键冲突', () => {
    const output = compile([
      createFlexLayout({
        children: [
          { kind: LayoutItemKind.Flex, child: leaf('flex-generated', 10, 10) },
          { kind: LayoutItemKind.Flex, key: 'item:0', child: leaf('flex-explicit', 10, 10) },
        ],
      }),
      createGridLayout({
        columns: [{ kind: 'fixed', value: 10 }],
        children: [
          { kind: LayoutItemKind.Grid, child: leaf('grid-generated', 10, 10) },
          { kind: LayoutItemKind.Grid, key: 'item:0', child: leaf('grid-explicit', 10, 10) },
        ],
      }),
      createOverlayLayout({
        children: [
          { kind: LayoutItemKind.Overlay, child: leaf('overlay-generated', 10, 10) },
          { kind: LayoutItemKind.Overlay, key: 'item:0', child: leaf('overlay-explicit', 10, 10) },
        ],
      }),
    ]);
    const artifacts = compositeArtifacts(output);

    expect(artifacts.map(artifact => artifact.value.items.map(item => item.key))).toEqual([
      ['item:0:1', 'item:0'],
      ['item:0:1', 'item:0'],
      ['item:0:1', 'item:0'],
    ]);
  });

  it('默认投影直接使用空轨道、跨轨槽位、物理行、间隔类型和显式定位锚点', () => {
    const fixed = (value: number) => ({ kind: 'fixed' as const, value });
    const output = compile([
      createGridLayout({
        columns: [fixed(10), fixed(20), fixed(30)],
        rows: [fixed(8)],
        columnGap: 2,
        children: [{ kind: 'grid', column: { start: 0, span: 2 }, child: leaf('span', 32, 8) }],
      }),
      createFlexLayout({
        size: { x: fixed(60), y: fixed(32) },
        wrap: 'wrap',
        justifyContent: 'space-between',
        gap: { column: 2, row: 3 },
        children: [20, 20, 30].map((width, index) => ({
          kind: 'flex',
          shrink: 0,
          basis: width,
          child: leaf('f' + index, width, 8),
        })),
      }),
      createOverlayLayout({
        size: { x: fixed(50), y: fixed(25) },
        children: [
          { kind: 'overlay', child: leaf('aligned', 5, 5) },
          { kind: 'overlay', child: leaf('positioned', 5, 5), placement: { kind: 'positioned', at: { x: 30, y: 15 } } },
        ],
      }),
    ]);
    const [grid, flex, overlay] = compositeArtifacts(output).map(entry => entry.value);
    const paths = (artifact: typeof grid) => {
      const [group] = layoutGuides(artifact, { color: '#123456' });
      if (group.type !== 'scope' || 'namespace' in group) throw Error('expected guide scope');
      return group.children.map(child => ChildSchema.parse(child));
    };
    const rectangle = (from: Array<number>, to: Array<number>) =>
      expect.objectContaining({
        children: expect.arrayContaining([{ type: 'step', kind: 'rectangle', from, to }]),
      });
    expect(paths(grid)).toEqual(expect.arrayContaining([rectangle([34, 0], [64, 8]), rectangle([0, 0], [32, 8])]));
    if (flex.kind !== 'flex') throw Error('expected Flex artifact');
    expect(flex.lines).toHaveLength(2);
    expect(new Set(flex.spacing.map(space => space.kind))).toEqual(new Set(['gap', 'distributed']));
    const onlyGaps = createLayoutGuides({ base: 'none', layers: { gap: { color: '#abcdef' } } });
    const [gaps] = onlyGaps(flex, { color: '#123456' });
    if (gaps.type !== 'scope' || 'namespace' in gaps) throw Error('expected gap scope');
    expect(gaps.children).toHaveLength(flex.spacing.filter(space => space.kind === 'gap').length);
    for (const child of gaps.children)
      expect(child).toMatchObject({ style: { stroke: '#abcdef', fill: { rotation: -45, color: '#abcdef' } } });
    expect(onlyGaps(overlay, { color: '#123456' })).toEqual([]);
    const themeGaps = createLayoutGuides({ base: 'none', layers: { gap: true } });
    const [inheritedGaps] = themeGaps(flex, { color: '#123456' });
    if (inheritedGaps.type !== 'scope' || 'namespace' in inheritedGaps) throw Error('expected theme gap scope');
    for (const child of inheritedGaps.children)
      expect(child).toMatchObject({ style: { stroke: '#123456', fill: { rotation: -45, color: '#123456' } } });
    const withoutBoundsAndGaps = createLayoutGuides({ layers: { bounds: false, gap: false } });
    const [filtered] = withoutBoundsAndGaps(flex, { color: '#123456' });
    const [full] = layoutGuides(flex, { color: '#123456' });
    if (filtered.type !== 'scope' || 'namespace' in filtered || full.type !== 'scope' || 'namespace' in full)
      throw Error('expected flex guide scopes');
    expect(filtered.children).toHaveLength(
      full.children.length - 2 - flex.spacing.filter(space => space.kind === 'gap').length,
    );
    const flexPaths = paths(flex);
    for (const line of flex.lines)
      expect(flexPaths).toContainEqual(
        rectangle(
          [line.mainStart, line.crossStart],
          [line.mainStart + line.mainSize, line.crossStart + line.crossSize],
        ),
      );
    expect(flexPaths).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          style: expect.objectContaining({
            fill: expect.objectContaining({ kind: 'pattern', rotation: -45, color: '#123456' }),
          }),
        }),
        expect.objectContaining({ style: expect.objectContaining({ stroke: '#123456', dashPattern: [6, 4] }) }),
      ]),
    );
    const overlayPaths = paths(overlay);
    expect(overlayPaths).toHaveLength(6); // 两个容器框、两个槽位，只有 positioned 项追加两个标记
    expect(overlayPaths).toContainEqual(rectangle([28, 13], [32, 17]));
    expect(overlayPaths).toContainEqual(
      expect.objectContaining({ children: expect.arrayContaining([{ type: 'step', kind: 'move', to: [26, 15] }]) }),
    );
  });

  it('记录 Flex 物理行、编写项目、翻译边界和裁剪溢出', () => {
    const output = compile([
      createFlexLayout({
        size: { x: { kind: 'fixed', value: 25 }, y: { kind: 'fixed', value: 20 } },
        wrap: FlexLayoutWrap.Wrap,
        gap: { column: 6, row: 0 },
        overflow: LayoutOverflow.Clip,
        children: [
          {
            kind: LayoutItemKind.Flex,
            key: 'a',
            child: leaf('a', 20, 8, { x: -2, y: 1 }),
            basis: 10,
            min: 0,
            max: 10,
          },
          { kind: LayoutItemKind.Flex, key: 'b', child: leaf('b', 20, 8) },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as FlexLayoutCompileArtifact;

    expect(artifact.value.kind).toBe('flex');
    expect(
      artifact.value.items.map(item => ({ key: item.key, sourceIndex: item.sourceIndex, line: item.line })),
    ).toEqual([
      { key: 'a', sourceIndex: 0, line: 0 },
      { key: 'b', sourceIndex: 1, line: 1 },
    ]);
    expect(artifact.value.lines.map(line => line.itemKeys)).toEqual([['a'], ['b']]);
    expect(artifact.value.items[0].slotBounds).not.toEqual(artifact.value.items[0].allocationBounds);
  });

  it('以最终物理顺序记录反向和换行 Flex 行', () => {
    const output = compile([
      createFlexLayout({
        size: { x: { kind: 'fixed', value: 60 }, y: { kind: 'fixed', value: 50 } },
        direction: FlexLayoutDirection.RowReverse,
        wrap: FlexLayoutWrap.WrapReverse,
        gap: { column: 5, row: 5 },
        alignItems: LayoutAlignment.Start,
        children: ['a', 'b', 'c'].map(key => ({
          kind: LayoutItemKind.Flex,
          key,
          child: leaf(key, 30, 10),
          basis: 30,
          shrink: 0,
        })),
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as FlexLayoutCompileArtifact;

    expect(artifact.value.items.map(item => ({ key: item.key, line: item.line }))).toEqual([
      { key: 'a', line: 2 },
      { key: 'b', line: 1 },
      { key: 'c', line: 0 },
    ]);
    expect(artifact.value.lines.map(line => line.itemKeys)).toEqual([['c'], ['b'], ['a']]);
    expect(artifact.value.lines.map(line => line.crossStart)).toEqual([10, 25, 40]);
  });

  it('记录 Grid 显式和隐式轨道几何以及已解析的项目跨度', () => {
    const output = compile([
      createGridLayout({
        columns: [{ kind: 'fixed', value: 10 }],
        implicitColumn: { kind: 'content', mode: 'natural' },
        children: [
          {
            kind: LayoutItemKind.Grid,
            key: 'cell',
            child: leaf('cell', 12, 6),
            column: { start: 1, span: 1 },
            row: { start: 0, span: 1 },
          },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as GridLayoutCompileArtifact;

    expect(artifact.value.kind).toBe('grid');
    expect(artifact.value.columns).toEqual([
      { start: 0, size: 10 },
      { start: 10, size: 12 },
    ]);
    expect(artifact.value.rows).toHaveLength(1);
    expect(artifact.value.items[0]).toMatchObject({ column: 1, row: 0, columnSpan: 1, rowSpan: 1 });
  });

  it('按作者顺序记录 Overlay 项与定位锚点', () => {
    const output = compile([
      createOverlayLayout({
        size: { x: { kind: 'fixed', value: 20 }, y: { kind: 'fixed', value: 10 } },
        children: [
          { kind: LayoutItemKind.Overlay, key: 'a', child: leaf('a', 4, 4), zIndex: 2 },
          {
            kind: LayoutItemKind.Overlay,
            key: 'b',
            child: leaf('b', 4, 4),
            placement: { kind: OverlayPlacementKind.Positioned, at: { x: 50, y: 0 } },
            sizeParticipation: LayoutSizeParticipation.Exclude,
            zIndex: -1,
          },
          { kind: LayoutItemKind.Overlay, key: 'c', child: leaf('c', 4, 4), zIndex: 2 },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as OverlayLayoutCompileArtifact;

    expect(artifact.value.items.map(item => item.key)).toEqual(['a', 'b', 'c']);
    expect(artifact.value.items[1]).toMatchObject({
      placement: 'positioned',
      position: { target: { x: 50, y: 0 }, slotAnchor: { x: 50, y: 0 } },
    });
  });

  it('记录槽位、分配与视觉边界，无需诊断', () => {
    const { output, warnings } = compileWithWarnings([
      createOverlayLayout({
        size: { x: { kind: 'fixed', value: 20 }, y: { kind: 'fixed', value: 20 } },
        padding: 2,
        overflow: LayoutOverflow.Clip,
        justifyItems: LayoutAlignment.Start,
        alignItems: LayoutAlignment.Start,
        children: [
          {
            kind: LayoutItemKind.Overlay,
            key: 'allocation-overflow',
            child: leaf('allocation-overflow', 25, 8),
          },
          {
            kind: LayoutItemKind.Overlay,
            key: 'visual-overflow',
            child: leaf('visual-overflow', 4, 4, { x: 0, y: 0 }, { visualX: 30, visualY: 2, visualSize: 4 }),
          },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as OverlayLayoutCompileArtifact;
    const allocation = artifact.value.items.find(item => item.key === 'allocation-overflow');
    const visual = artifact.value.items.find(item => item.key === 'visual-overflow');

    expect(warnings).toEqual([]);
    expect(allocation).toMatchObject({
      marginBounds: { x: 2, y: 2, width: 16, height: 8 },
      slotBounds: { x: 2, y: 2, width: 16, height: 8 },
      allocationBounds: { x: 2, y: 2, width: 25, height: 8 },
      translation: { x: 2, y: 2 },
    });
    expect(visual?.visualBounds.x).toBeGreaterThan(20);
  });

  it('在有限父槽内保留空填充布局分配', () => {
    const inner = createGridLayout({
      columns: [{ kind: 'fixed', value: 10 }],
      size: { x: { kind: 'fill' }, y: { kind: 'fill' } },
    });
    const output = compile([
      createOverlayLayout({
        size: { x: { kind: 'fixed', value: 40 }, y: { kind: 'fixed', value: 20 } },
        children: [
          {
            kind: LayoutItemKind.Overlay,
            key: 'fill',
            child: inner,
            placement: {
              kind: OverlayPlacementKind.Positioned,
              at: { x: 0, y: 0 },
              anchor: { x: 0, y: 0 },
              width: 40,
              height: 20,
            },
            sizeParticipation: LayoutSizeParticipation.Exclude,
          },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output).find(value => value.type === 'gridLayout') as GridLayoutCompileArtifact;

    expect(artifact.value).toEqual({
      kind: 'grid',
      container: {
        allocationBounds: { x: 0, y: 0, width: 40, height: 20 },
        contentBounds: { x: 0, y: 0, width: 40, height: 20 },
      },
      items: [],
      columns: [{ start: 0, size: 10 }],
      rows: [{ start: 0, size: 0 }],
      spacing: [
        { kind: 'distributed', axis: 'x', bounds: { x: 10, y: 0, width: 30, height: 20 } },
        { kind: 'distributed', axis: 'y', bounds: { x: 0, y: 0, width: 40, height: 20 } },
      ],
    });
  });

  it('将嵌套布局产物保留在独立出现和本地键空间中', () => {
    const inner = createOverlayLayout({
      size: { x: { kind: 'fixed', value: 10 }, y: { kind: 'fixed', value: 10 } },
      children: [{ kind: LayoutItemKind.Overlay, key: 'local', child: leaf('nested-leaf', 5, 5) }],
    });
    const output = compile([
      createFlexLayout({
        size: { x: { kind: 'fixed', value: 20 }, y: { kind: 'fixed', value: 10 } },
        children: [{ kind: LayoutItemKind.Flex, key: 'local', child: inner }],
      }),
    ]);
    const artifacts = compositeArtifacts(output);
    const flex = artifacts.find(artifact => artifact.type === 'flexLayout') as FlexLayoutCompileArtifact;
    const overlay = artifacts.find(artifact => artifact.type === 'overlayLayout') as OverlayLayoutCompileArtifact;

    expect(flex.value.items[0].key).toBe('local');
    expect(overlay.value.items[0].key).toBe('local');
    expect(flex.occurrence).not.toEqual(overlay.occurrence);
    expect(overlay.occurrence.expansionPath.some(segment => segment.kind === 'replay')).toBe(true);
  });
});
