import { expect, it } from 'vitest';

import { suite as flex } from './flex/suite';
import { suite as overlay } from './overlay/suite';

it('原点可省略，偏离原点和额外的容器间距不可省略判分', () => {
  const item = flex.cases.find(c => c.id === 'F10')!;
  const child = item.expected.children![0];
  const answer = (position?: Array<number>, gap?: number) =>
    JSON.stringify({ ...item.expected, gap, children: [{ ...child, child: { type: 'node', text: 'A', position } }] });
  expect(flex.grade(item, answer()).success).toBe(true);
  expect(flex.grade(item, answer([1, 0])).success).toBe(false);
  expect(flex.grade(item, answer(undefined, 0)).success).toBe(false);
});
it('空容器可显式写空数组，不能增加子项', () => {
  const item = flex.cases.find(c => c.id === 'F04')!;
  expect(flex.grade(item, JSON.stringify({ ...item.expected, children: [] })).success).toBe(true);
  const children = flex.cases.find(c => c.id === 'F03')!.expected.children;
  expect(flex.grade(item, JSON.stringify({ ...item.expected, children })).success).toBe(false);
});
it('横移时纵移量可显式为零，但不是任意值', () => {
  const item = overlay.cases.find(c => c.id === 'O13')!;
  for (const y of [0, 1]) {
    const children = [{ ...item.expected.children![0], offset: { x: 4, y } }];
    expect(overlay.grade(item, JSON.stringify({ ...item.expected, children })).success).toBe(y === 0);
  }
});
it('默认容器对齐可显式写出，但不得覆盖另一项的锚点', () => {
  const item = overlay.cases.find(c => c.id === 'O11')!;
  const [a, b] = item.expected.children!;
  const children = [{ ...a, placement: { kind: 'aligned' } }, b];
  expect(overlay.grade(item, JSON.stringify({ ...item.expected, children })).success).toBe(true);
  const placement = { ...b.placement, anchor: { x: 0.5, y: 0.5 } };
  expect(
    overlay.grade(item, JSON.stringify({ ...item.expected, children: [children[0], { ...b, placement }] })).success,
  ).toBe(false);
});
it('给定的内层 Flex 原样保留，即使加入默认字段也不等价', () => {
  const item = overlay.cases.find(c => c.id === 'O06')!;
  const slot = item.expected.children![0];
  expect(overlay.grade(item, JSON.stringify(item.expected)).success).toBe(true);
  const child = { namespace: 'layout', type: 'flexLayout', size: { x: { kind: 'fixed', value: 24 } }, children: [] };
  expect(overlay.grade(item, JSON.stringify({ ...item.expected, children: [{ ...slot, child }] })).success).toBe(false);
});
