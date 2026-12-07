import type { JsonObject } from '@retikz/foundation';

import type { Task } from '../subject';

export const line = (y: number) => [
  { type: 'step', kind: 'move', to: [0, y] },
  { type: 'step', kind: 'line', to: [100, y] },
];
export const centerline = (kindOptions: JsonObject) => ({
  type: 'path',
  kind: 'ribbon',
  children: line(0),
  kindOptions,
});
const route = '用移动和直线两步，从原点向右画到 (100,0)。';
export const construction: Array<Task> = [
  {
    id: 'ribbon-registered',
    task:
      route +
      '使用名为 bulge 的已注册曲线，透传 base=8、peak=14。终点用名为 arc 的端帽，透传 center=[3,0]、radius=5 和 sweep="long"。宽度全部位于右侧。',
    expected: centerline({
      width: { kind: 'profile', name: 'bulge', params: { base: 8, peak: 14 } },
      align: 'right',
      end: { cap: { name: 'arc', params: { center: [3, 0], radius: 5, sweep: 'long' } } },
    }),
  },
  {
    id: 'ribbon-taper',
    task: route + '宽度沿路程从 8 线性减到 2。',
    expected: centerline({ width: { kind: 'taper', start: 8, end: 2 } }),
    counterexample: { expected: centerline({ width: { kind: 'taper', start: 2, end: 8 } }), reason: '起终宽度颠倒' },
  },
  {
    id: 'ribbon-boundary',
    task: '保留两条独立边界，不从中心线生成。上边从 (0,0) 直达 (100,0)，下边从 (0,6) 直达 (100,6)，均以移动再连线记录。',
    expected: { type: 'path', kind: 'ribbon', kindOptions: { mode: 'boundary', upper: line(0), lower: line(6) } },
    mustOmit: ['children', 'label', 'kindOptions.width'],
  },
  {
    id: 'ribbon-stops',
    task:
      route +
      '使用三个阶梯宽度控制点：起点 2，四分之一处 9，终点 0。全部宽度在左侧，固定取 20 个截面，起点方帽，终点半圆帽。',
    expected: centerline({
      width: {
        kind: 'stops',
        interpolation: 'step',
        stops: [
          { offset: 0, value: 2 },
          { offset: 0.25, value: 9 },
          { offset: 1, value: 0 },
        ],
      },
      align: 'left',
      sampling: { kind: 'fixed', samples: 20 },
      start: { cap: { name: 'square' } },
      end: { cap: { name: 'round' } },
    }),
  },
  {
    id: 'ribbon-labels',
    task:
      route +
      '宽度用恒定值 12。起点截面用角度 90° 指定并标“源”，终点用向量 (0,1) 指定并标“汇”。沿带另设两个文字，带内“流”，带外“速”。按段长 3 自适应取样，最多 80 个截面。',
    expected: centerline({
      width: { kind: 'fixed', value: 12 },
      start: { direction: 90, label: { text: '源' } },
      end: { direction: [0, 1], label: { text: '汇' } },
      label: [
        { text: '流', placement: 'inside' },
        { text: '速', placement: 'outside' },
      ],
      sampling: { kind: 'adaptive', tolerance: 3, maxSamples: 80 },
    }),
  },
  {
    id: 'ribbon-profile',
    task:
      route +
      '采用注册宽度曲线 flow.custom，透传参数 gain 为 2。终点使用注册端帽 port.custom，透传参数 size 为 3；起点显式使用平端帽。',
    expected: centerline({
      width: { kind: 'profile', name: 'flow.custom', params: { gain: 2 } },
      end: { cap: { name: 'port.custom', params: { size: 3 } } },
      start: { cap: { name: 'butt' } },
    }),
  },
  {
    id: 'ribbon-direction',
    task:
      route +
      '显式选择中心线模式。用首尾渐变使宽度从 3 平滑过渡到 8。起点截面自动，终点用极坐标半径 1、角度 30° 指定。单个带内标签写“热”。',
    expected: centerline({
      mode: 'centerline',
      width: { kind: 'taper', start: 3, end: 8, interpolation: 'smooth' },
      start: { direction: 'auto' },
      end: { direction: { radius: 1, angle: 30 } },
      label: { placement: 'inside', text: '热' },
    }),
  },
];
