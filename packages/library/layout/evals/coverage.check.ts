import { expect, it } from 'vitest';
import { ZodType } from 'zod';

import { inspectSchemaEvalCoverage } from '../../../../scripts/evals';
import * as layout from '../src';
import { suite as flex } from './flex/suite';
import { suite as grid } from './grid/suite';
import { suite as overlay } from './overlay/suite';

it('完整容器、子项及组合输入覆盖包根公开作者 schema', () => {
  const flexItems = flex.cases.flatMap(c => c.expected.children ?? []);
  const gridItems = grid.cases.flatMap(c => c.expected.children ?? []);
  const overlayItems = overlay.cases.flatMap(c => c.expected.children ?? []);
  const witnessed = [...flexItems, ...gridItems, ...overlayItems];
  const publicInputs = Object.entries(layout)
    .filter(([name, value]) => value instanceof ZodType && !name.includes('Artifact'))
    .map(([name]) => name)
    .sort();
  const samples: Record<string, Array<unknown>> = {
    FlexLayoutSchema: flex.cases.map(c => c.expected),
    GridLayoutSchema: grid.cases.map(c => c.expected),
    OverlayLayoutSchema: overlay.cases.map(c => c.expected),
    FlexLayoutItemSchema: flexItems,
    GridLayoutItemSchema: gridItems,
    OverlayLayoutItemSchema: overlayItems,
    LayoutItemSchema: witnessed,
    LayoutItemBaseSchema: witnessed.map(({ kind, key, margin, child }) => ({ kind, key, margin, child })),
    LayoutContainerBoxSchema: flex.cases.map(({ expected: { size, padding, overflow } }) => ({
      size,
      padding,
      overflow,
    })),
    LayoutSizeSchema: flex.cases.map(c => c.expected.size),
    LayoutAxisSizeSchema: flex.cases.flatMap(c => Object.values(c.expected.size ?? {})),
    LayoutOverflowSchema: flex.cases.map(c => c.expected.overflow),
    LayoutAlignmentWithBaselineSchema: flex.cases.map(c => c.expected.alignItems),
    LayoutDistributionSchema: flex.cases.map(c => c.expected.alignContent),
    FlexMainDistributionSchema: flex.cases.map(c => c.expected.justifyContent),
    LayoutAlignmentSchema: grid.cases.map(c => c.expected.justifyItems),
    LayoutGapSchema: grid.cases.map(c => c.expected.columnGap),
    LayoutRowColumnGapSchema: flex.cases.map(c => c.expected.gap),
    GridPlacementSchema: grid.cases.flatMap(c => c.expected.children?.map(i => i.column) ?? []),
    GridTrackSchema: grid.cases.flatMap(c => c.expected.columns),
    GridTrackBreadthSchema: grid.cases.flatMap(c => c.expected.columns.filter(t => t.kind !== 'minmax')),
    OverlayPlacementSchema: overlay.cases.flatMap(c => c.expected.children?.map(i => i.placement) ?? []),
  };
  expect(Object.keys(samples).sort()).toEqual(publicInputs);
  for (const [name, values] of Object.entries(samples)) {
    const schema = layout[name as keyof typeof layout];
    expect(schema).toBeInstanceOf(ZodType);
    if (schema instanceof ZodType)
      for (const value of values.filter(v => v !== undefined)) expect(schema.safeParse(value).success, name).toBe(true);
    expect(
      values.some(v => v !== undefined),
      name,
    ).toBe(true);
  }
});

it('作者字段均映射到真实题目的赋值断言；共享结构在代表性宿主检查', () => {
  const reports = [
    inspectSchemaEvalCoverage(flex.contract, flex.cases, flex.grade),
    inspectSchemaEvalCoverage(grid.contract, grid.cases, grid.grade),
    inspectSchemaEvalCoverage(overlay.contract, overlay.cases, overlay.grade),
  ];
  const groups = new Map<string, boolean>();
  for (const [index, report] of reports.entries())
    for (const entry of report.entries) {
      // child 本身须判分，递归内容由 Core 拥有；布局只要求保真，不穷举 Core 图元。
      if (entry.path.includes('.child.') || entry.path.includes('.child[')) continue;
      if (entry.path.endsWith('.child') && entry.kind !== 'property') continue;
      const path = entry.path;
      const shared =
        /^\$\.(size|padding|overflow|id|key|pointerEvents|paintOnly)(\.|$)|^\$\.children\[\*\]\.(key|margin|child)(\.|$)/.test(
          path,
        );
      // 轨道及 placement 的相同子字段不因使用位置重复出题。
      const key =
        (shared ? 'box' : index) +
        ':' +
        path
          .replace(/\.(columns\[\*\]|rows\[\*\]|implicitColumn|implicitRow)(?=\.)/, '.track')
          .replace(/\.children\[\*\]\.(row|column)\./, '.children[*].axis.') +
        ':' +
        entry.kind +
        ':' +
        (entry.description ?? '') +
        ':' +
        (entry.pointer.match(/\/(?:anyOf|oneOf)\/\d+/g) ?? []).join('');
      groups.set(key, groups.get(key) === true || entry.status === 'direct');
    }
  expect([...groups].filter(([, hit]) => !hit).map(([key]) => key)).toEqual([]);
});
