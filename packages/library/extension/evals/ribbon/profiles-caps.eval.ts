import { RibbonArcCapSchema, bulgeRibbonWidthProfileDefinition } from '../../src';
import { subject } from '../subject';

const arcCap = subject(RibbonArcCapSchema, [
  {
    id: 'arc-cap-1',
    task: '端帽局部圆心沿外向偏 3、截面轴不偏，半径 5，取长弧。',
    expected: {
      center: [3, 0],
      radius: 5,
      sweep: 'long',
    },
  },
  {
    id: 'arc-cap-2',
    task: '局部圆心沿外向偏 3、截面轴不偏，半径 5，明确选择短弧。',
    expected: {
      center: [3, 0],
      radius: 5,
      sweep: 'short',
    },
  },
]);

const bulge = subject(bulgeRibbonWidthProfileDefinition.paramsSchema!, [
  {
    id: 'bulge-1',
    task: '带子两端宽 2，中点鼓到 9。',
    expected: {
      base: 2,
      peak: 9,
    },
  },
  {
    id: 'bulge-2',
    task: '带子两端宽 9，中点收窄到 2。',
    expected: {
      base: 9,
      peak: 2,
    },
  },
]);

export const profileCapSuites = [arcCap, bulge];
