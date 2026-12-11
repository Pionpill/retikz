import { describe, expect, it } from 'vitest';

import type {
  FlexLayoutArtifact,
  GridLayoutArtifact,
  LayoutArtifact,
  LayoutArtifactContainer,
  LayoutArtifactItemBase,
  LayoutSpacingArtifact,
  OverlayLayoutArtifact,
} from '../../src';
import {
  FlexLayoutArtifactSchema,
  GridLayoutArtifactSchema,
  LayoutArtifactContainerSchema,
  LayoutArtifactItemBaseSchema,
  LayoutArtifactSchema,
  LayoutSpacingArtifactSchema,
  OverlayLayoutArtifactSchema,
} from '../../src';

const rect = (x = 0, y = 0, width = 10, height = 10) => ({ x, y, width, height });

const container = {
  allocationBounds: rect(0, 0, 100, 60),
  contentBounds: rect(5, 5, 90, 50),
} satisfies LayoutArtifactContainer;

const item = (key: string, sourceIndex: number) =>
  ({
    key,
    sourceIndex,
    marginBounds: rect(8, 8, 24, 24),
    slotBounds: rect(10, 10, 20, 20),
    allocationBounds: rect(10, 10, 20, 20),
    visualBounds: rect(10, 10, 20, 20),
    translation: { x: 10, y: 10 },
  }) satisfies LayoutArtifactItemBase;

describe('布局产物 schema', () => {
  it('解析严格共享的 JSON 有效负载', () => {
    expect(LayoutArtifactContainerSchema.parse(container)).toEqual(container);
    expect(LayoutArtifactItemBaseSchema.parse(item('a', 0))).toMatchObject({ key: 'a', sourceIndex: 0 });
    expect(() => LayoutArtifactContainerSchema.parse({ ...container, extra: true })).toThrow();
    expect(() => LayoutArtifactItemBaseSchema.parse({ ...item('a', 0), translation: { x: 0, y: 0, z: 1 } })).toThrow();
    expect(() => LayoutArtifactItemBaseSchema.parse({ ...item('a', 0), slotBounds: rect(0, 0, -1, 1) })).toThrow();
  });

  it('验证严格的 JSON 安全间距段', () => {
    const values: Array<LayoutSpacingArtifact> = [
      { kind: 'gap', axis: 'x', bounds: rect(10, 5, 8, 0) },
      { kind: 'distributed', axis: 'y', bounds: rect(10, 5, 0, 8) },
    ];

    expect(values.map(value => LayoutSpacingArtifactSchema.parse(JSON.parse(JSON.stringify(value))))).toEqual(values);
    expect(() => LayoutSpacingArtifactSchema.parse({ ...values[0], kind: 'unknown' })).toThrow();
    expect(() => LayoutSpacingArtifactSchema.parse({ ...values[0], axis: 'z' })).toThrow();
    expect(() => LayoutSpacingArtifactSchema.parse({ ...values[0], extra: true })).toThrow();
  });

  it('验证 Flex 产物结构', () => {
    const value = {
      kind: 'flex',
      container,
      items: [
        { ...item('a', 0), line: 0 },
        { ...item('b', 1), line: 1 },
      ],
      lines: [
        { index: 0, itemKeys: ['a'], mainAxis: 'x', mainStart: 5, mainSize: 90, crossStart: 5, crossSize: 20 },
        { index: 1, itemKeys: ['b'], mainAxis: 'x', mainStart: 5, mainSize: 90, crossStart: 25, crossSize: 30 },
      ],
      spacing: [{ kind: 'gap', axis: 'x', bounds: rect(48, 5, 4, 20) }],
    } satisfies FlexLayoutArtifact;

    expect(FlexLayoutArtifactSchema.parse(value)).toEqual(value);
    expect(() => FlexLayoutArtifactSchema.parse({ ...value, spacing: undefined })).toThrow();
  });

  it('验证 Grid 产物结构', () => {
    const value = {
      kind: 'grid',
      container,
      items: [{ ...item('cell', 0), column: 0, row: 0, columnSpan: 2, rowSpan: 1 }],
      columns: [
        { start: 5, size: 40 },
        { start: 50, size: 45 },
      ],
      rows: [{ start: 5, size: 50 }],
      spacing: [{ kind: 'distributed', axis: 'x', bounds: rect(45, 5, 5, 50) }],
    } satisfies GridLayoutArtifact;

    expect(GridLayoutArtifactSchema.parse(value)).toEqual(value);
    expect(() => GridLayoutArtifactSchema.parse({ ...value, spacing: undefined })).toThrow();
    expect(() => GridLayoutArtifactSchema.parse({ ...value, columns: [{ start: 5, size: -1 }] })).toThrow();
  });

  it('验证 Overlay 产物结构与定位分支', () => {
    const value = {
      kind: 'overlay',
      container,
      items: [
        { ...item('a', 0), placement: 'aligned' },
        {
          ...item('b', 1),
          placement: 'positioned',
          position: { target: { x: 20, y: 20 }, slotAnchor: { x: 20, y: 20 } },
        },
        { ...item('c', 2), placement: 'aligned' },
      ],
    } satisfies OverlayLayoutArtifact;

    expect(OverlayLayoutArtifactSchema.parse(value)).toEqual(value);
    expect(() =>
      OverlayLayoutArtifactSchema.parse({
        ...value,
        items: value.items.map((entry, index) => (index === 1 ? { ...entry, position: undefined } : entry)),
      }),
    ).toThrow();
    expect(() =>
      OverlayLayoutArtifactSchema.parse({
        ...value,
        items: value.items.map((entry, index) =>
          index === 0 ? { ...entry, position: { target: { x: 20, y: 20 }, slotAnchor: { x: 20, y: 20 } } } : entry,
        ),
      }),
    ).toThrow();
  });

  it('为所有布局有效负载提供一个有区别的公共联盟', () => {
    const values: Array<LayoutArtifact> = [
      { kind: 'flex', container, items: [], lines: [], spacing: [] },
      { kind: 'grid', container, items: [], columns: [], rows: [], spacing: [] },
      { kind: 'overlay', container, items: [] },
    ];

    expect(values.map(value => LayoutArtifactSchema.parse(value).kind)).toEqual(['flex', 'grid', 'overlay']);
  });
});
