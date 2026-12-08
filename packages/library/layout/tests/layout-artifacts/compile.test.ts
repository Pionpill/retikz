import type { IRChild, IRScene, LayoutChildResult } from '@retikz/core';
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
import { createLayoutArtifactItem, sortLayoutSpacing } from '../../src/shared/artifact';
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
          visualBounds: { x: 0, y: 0, width: 0, height: 0 },
          visibleBounds: null,
        },
        items: [],
      });
    }
  });

  it('为空布局保留固定分配和规范的零视觉几何形状', () => {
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
          visualBounds: { x: 0, y: 0, width: 0, height: 0 },
          visibleBounds: null,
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
    expect(artifact.value.items[0].overflow.allocation.x).toBe(true);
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

  it('记录 Grid 显式和隐式跟踪以及已解析的项目跨度', () => {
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
    expect(
      artifact.value.columns.map(track => ({
        index: track.index,
        sourceKind: track.sourceKind,
        implicit: track.implicit,
      })),
    ).toEqual([
      { index: 0, sourceKind: 'fixed', implicit: false },
      { index: 1, sourceKind: 'content-natural', implicit: true },
    ]);
    expect(artifact.value.rows).toHaveLength(1);
    expect(artifact.value.items[0]).toMatchObject({ column: 1, row: 0, columnSpan: 1, rowSpan: 1 });
  });

  it('对每个 Grid 轨道源类型进行分类', () => {
    const output = compile([
      createGridLayout({
        size: { x: { kind: 'fixed', value: 100 }, y: { kind: 'fixed', value: 10 } },
        columns: [
          { kind: 'fixed', value: 10 },
          { kind: 'content', mode: 'minimum' },
          { kind: 'content', mode: 'natural' },
          { kind: 'fraction', factor: 1 },
          { kind: 'minmax', min: { kind: 'fixed', value: 5 }, max: { kind: 'fraction', factor: 1 } },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as GridLayoutCompileArtifact;

    expect(artifact.value.columns.map(track => track.sourceKind)).toEqual([
      'fixed',
      'content-minimum',
      'content-natural',
      'fraction',
      'minmax',
    ]);
    expect(artifact.value.columns.map(track => track.index)).toEqual([0, 1, 2, 3, 4]);
    expect(artifact.value.columns.every(track => track.implicit === false)).toBe(true);
  });

  it('将 Overlay 编写身份与稳定的绘制顺序分开', () => {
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
    expect(artifact.value.paintOrder).toEqual(['b', 'a', 'c']);
    expect(artifact.value.items[1]).toMatchObject({
      placement: 'positioned',
      sizeParticipation: 'exclude',
      zIndex: -1,
    });
  });

  it('记录槽位、分配、视觉和裁剪溢出，无需诊断', () => {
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
          {
            kind: LayoutItemKind.Overlay,
            key: 'fully-clipped',
            child: leaf('fully-clipped', 4, 4, { x: 0, y: 0 }, { visualX: 2, visualY: 2, visualSize: 4 }),
            placement: {
              kind: OverlayPlacementKind.Positioned,
              at: { x: 30, y: 0 },
              anchor: { x: 0, y: 0 },
            },
          },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as OverlayLayoutCompileArtifact;
    const allocation = artifact.value.items.find(item => item.key === 'allocation-overflow');
    const visual = artifact.value.items.find(item => item.key === 'visual-overflow');
    const fullyClipped = artifact.value.items.find(item => item.key === 'fully-clipped');

    expect(warnings).toEqual([]);
    expect(allocation).toMatchObject({
      marginBounds: { x: 2, y: 2, width: 16, height: 8 },
      slotBounds: { x: 2, y: 2, width: 16, height: 8 },
      allocationBounds: { x: 2, y: 2, width: 25, height: 8 },
      translation: { x: 2, y: 2 },
      overflow: { allocation: { x: true, y: false }, clipped: false },
    });
    expect(visual?.overflow).toMatchObject({
      allocation: { x: false, y: false },
      visual: { x: true, y: true },
      clipped: true,
    });
    expect(fullyClipped).toMatchObject({ visibleBounds: null, overflow: { clipped: true } });
  });

  it('将 epsilon 小视觉交叉变化标记为实际裁剪', () => {
    const delta = 1e-13;
    const result: LayoutChildResult = {
      slotSize: { width: 20, height: 20 },
      allocationBounds: { x: 0, y: 0, width: 20, height: 20 },
      visualBounds: { x: 0, y: 0, width: 20 + delta, height: 20 },
      replay: Object.freeze({}) as unknown as LayoutChildResult['replay'],
    };
    const item = createLayoutArtifactItem({
      key: 'epsilon-clipped',
      sourceIndex: 0,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      slotBounds: { x: 0, y: 0, width: 20, height: 20 },
      result,
      translation: { x: 0, y: 0 },
      containerAllocation: { x: 0, y: 0, width: 20, height: 20 },
      overflow: LayoutOverflow.Clip,
    });

    expect(item.visualBounds.x + item.visualBounds.width).toBeGreaterThan(20);
    expect(item.visibleBounds).not.toEqual(item.visualBounds);
    expect(item.overflow.clipped).toBe(true);
  });

  it('当对面的项目被完全剪切时，保持容器可见边界为空', () => {
    const output = compile([
      createOverlayLayout({
        size: { x: { kind: 'fixed', value: 20 }, y: { kind: 'fixed', value: 20 } },
        overflow: LayoutOverflow.Clip,
        children: [
          {
            kind: LayoutItemKind.Overlay,
            key: 'left',
            child: leaf('left', 4, 4, { x: 0, y: 0 }, { visualX: 2, visualY: 2, visualSize: 4 }),
            placement: {
              kind: OverlayPlacementKind.Positioned,
              at: { x: -10, y: 0 },
              anchor: { x: 0, y: 0 },
            },
            sizeParticipation: LayoutSizeParticipation.Exclude,
          },
          {
            kind: LayoutItemKind.Overlay,
            key: 'right',
            child: leaf('right', 4, 4, { x: 0, y: 0 }, { visualX: 2, visualY: 2, visualSize: 4 }),
            placement: {
              kind: OverlayPlacementKind.Positioned,
              at: { x: 30, y: 0 },
              anchor: { x: 0, y: 0 },
            },
            sizeParticipation: LayoutSizeParticipation.Exclude,
          },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as OverlayLayoutCompileArtifact;

    expect(artifact.value.items.map(item => item.visibleBounds)).toEqual([null, null]);
    expect(artifact.value.container.visibleBounds).toBeNull();
  });

  it('将单个和分离的简并可见策略边界标准化为空', () => {
    const positionedItem = (key: string, x: number) => ({
      kind: LayoutItemKind.Overlay,
      key,
      child: leaf(key, 4, 4),
      placement: {
        kind: OverlayPlacementKind.Positioned,
        at: { x, y: 0 },
        anchor: { x: 0, y: 0 },
      },
      sizeParticipation: LayoutSizeParticipation.Exclude,
    });
    const output = compile([
      createOverlayLayout({
        size: { x: { kind: 'fixed', value: 20 }, y: { kind: 'fixed', value: 20 } },
        overflow: LayoutOverflow.Visible,
        children: [positionedItem('single', 4)],
      }),
      createOverlayLayout({
        size: { x: { kind: 'fixed', value: 20 }, y: { kind: 'fixed', value: 20 } },
        overflow: LayoutOverflow.Visible,
        children: [positionedItem('left-degenerate', -10), positionedItem('right-degenerate', 30)],
      }),
    ]);
    const artifacts = compositeArtifacts(output) as Array<OverlayLayoutCompileArtifact>;

    expect(artifacts[0].value.items.map(item => item.visibleBounds)).toEqual([null]);
    expect(artifacts[0].value.container.visibleBounds).toBeNull();
    expect(artifacts[1].value.items.map(item => item.visibleBounds)).toEqual([null, null]);
    expect(artifacts[1].value.container.visibleBounds).toBeNull();
  });

  it('记录翻译的真实和回退对齐辅助线', () => {
    const output = compile([
      createOverlayLayout({
        size: { x: { kind: 'fixed', value: 30 }, y: { kind: 'fixed', value: 20 } },
        padding: 2,
        justifyItems: LayoutAlignment.Start,
        alignItems: LayoutAlignment.FirstBaseline,
        children: [
          {
            kind: LayoutItemKind.Overlay,
            key: 'real',
            child: leaf('real', 10, 5, { x: 0, y: 0 }, { firstBaseline: 3 }),
          },
          { kind: LayoutItemKind.Overlay, key: 'fallback', child: leaf('fallback', 10, 6) },
        ],
      }),
    ]);
    const artifact = compositeArtifacts(output)[0] as OverlayLayoutCompileArtifact;

    expect(artifact.value.items.map(item => ({ key: item.key, guide: item.alignmentGuide }))).toEqual([
      { key: 'real', guide: { name: 'first-baseline', position: 5, fallback: false } },
      { key: 'fallback', guide: { name: 'first-baseline', position: 5, fallback: true } },
    ]);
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
        visualBounds: { x: 0, y: 0, width: 0, height: 0 },
        visibleBounds: null,
      },
      items: [],
      columns: [{ index: 0, start: 0, size: 10, sourceKind: 'fixed', implicit: false }],
      rows: [{ index: 0, start: 0, size: 0, sourceKind: 'content-natural', implicit: true }],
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
