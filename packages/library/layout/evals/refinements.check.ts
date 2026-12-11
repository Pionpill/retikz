import { expect, it } from 'vitest';
import type { ZodType } from 'zod';

import { suite as flex } from './flex/suite';
import { suite as grid } from './grid/suite';
import { suite as overlay } from './overlay/suite';

function expectIssue(schema: ZodType, value: unknown, path: Array<string | number>) {
  const parsed = schema.safeParse(value);
  expect(parsed.error?.issues.map(issue => issue.path)).toContainEqual(path);
}

// JSON Schema 不能完整传递 superRefine：这些是评分器校验，不作为模型必答的隐藏规则。
it('Flex 区分列方向的基线禁用、尺寸逆序与重复局部键', () => {
  const item = flex.cases.find(c => c.id === 'F03')!;
  const source = item.expected;
  const child = source.children![0];
  for (const change of [
    { direction: 'column' },
    { size: { x: { kind: 'fill', min: 6, max: 5 } } },
    { children: [{ ...child, min: 42 }] },
    { children: [child, child] },
  ]) {
    expect(flex.grade(item, JSON.stringify({ ...source, ...change })).schemaValid).toBe(false);
  }
});
it('Grid 校验起点加跨度以及固定轨道上下限', () => {
  const item = grid.cases.find(c => c.id === 'G01')!;
  const child = item.expected.children![0];
  for (const change of [
    { children: [{ ...child, column: { start: 9999, span: 2 } }] },
    { columns: [{ kind: 'minmax', min: { kind: 'fixed', value: 21 }, max: { kind: 'fixed', value: 20 } }] },
  ]) {
    expect(grid.grade(item, JSON.stringify({ ...item.expected, ...change })).schemaValid).toBe(false);
  }
});
it('Overlay 按实际继承的基线检查定点放置与对齐后的纵移', () => {
  const item = overlay.cases.find(c => c.id === 'O02')!;
  const child = item.expected.children![0];
  for (const placement of [child.placement, { kind: 'aligned' }]) {
    const answer = { ...item.expected, children: [{ ...child, placement, alignSelf: undefined, offset: { y: 1 } }] };
    expect(overlay.grade(item, JSON.stringify(answer)).schemaValid).toBe(false);
  }
});

it('方向限制同时适用于容器默认基线与子项覆盖', () => {
  const item = flex.cases.find(c => c.id === 'F03')!;
  for (const direction of ['column', 'column-reverse']) {
    for (const baseline of ['first-baseline', 'last-baseline']) {
      expectIssue(flex.schema, { ...item.expected, children: [], direction, alignItems: baseline }, ['alignItems']);
      expectIssue(
        flex.schema,
        { ...item.expected, direction, children: [{ ...item.expected.children![0], alignSelf: baseline }] },
        ['children', 0, 'alignSelf'],
      );
    }
  }
});

it('内容与填充轴接受相等的上下限，逆序时指向对应轴', () => {
  for (const axis of ['x', 'y'])
    for (const kind of ['content', 'fill']) {
      const box = { namespace: 'layout', type: 'flexLayout' };
      expect(flex.schema.safeParse({ ...box, size: { [axis]: { kind, min: 0, max: 0 } } }).success).toBe(true);
      expectIssue(flex.schema, { ...box, size: { [axis]: { kind, min: 1, max: 0 } } }, ['size', axis, 'max']);
    }
});

it('Grid 的行列分别检查起点与跨度之和；恰到边界合法', () => {
  const item = grid.cases.find(c => c.id === 'G01')!;
  const child = item.expected.children![0];
  for (const axis of ['row', 'column']) {
    const answer = (start: number, span: number) => ({
      ...item.expected,
      children: [{ ...child, [axis]: { start, span } }],
    });
    expect(grid.schema.safeParse(answer(9998, 2)).success).toBe(true);
    for (const [start, span] of [
      [9999, 2],
      [10000, 1],
    ])
      expectIssue(grid.schema, answer(start, span), ['children', 0, axis, 'start']);
  }
});

it('局部子项键在三个容器中都必须唯一，缺省键不等于重名', () => {
  for (const [schema, expected] of [
    [flex.schema, flex.cases.find(c => c.id === 'F03')!.expected],
    [grid.schema, grid.cases.find(c => c.id === 'G01')!.expected],
    [overlay.schema, overlay.cases.find(c => c.id === 'O01')!.expected],
  ] as const) {
    const child = expected.children![0];
    const repeated = (key?: string) => ({
      ...expected,
      children: [
        { ...child, key },
        { ...child, key },
      ],
    });
    expect(schema.safeParse(repeated()).success).toBe(true);
    expectIssue(schema, repeated('same'), ['children', 1, 'key']);
  }
});
