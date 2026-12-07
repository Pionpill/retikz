import type { Task } from '../subject';
import { centerline } from './construction.eval';

const route = '从原点移动起笔，直线到 (100,0)，用固定宽度 8 的流带。';
const width = { kind: 'fixed', value: 8 };
const band = centerline({ width });
export const hostCases: Array<Task> = [
  {
    id: 'ribbon-label-defaults',
    task:
      route +
      '按顺序标两段文字：“外”用带外默认位置，“内”在带内并沿中心对齐。能由默认规则决定的位置与侧向都不要写，不要在整条路径上挂标签。',
    expected: centerline({ width, label: [{ text: '外' }, { text: '内', placement: 'inside' }] }),
    mustOmit: ['label', 'kindOptions.label.0.placement', 'kindOptions.label.0.side', 'kindOptions.label.1.side'],
    counterexample: {
      expected: centerline({
        width,
        label: [
          { text: '外', placement: 'inside' },
          { text: '内', placement: 'inside' },
        ],
      }),
      reason: '把带外的文字也放到了带内',
    },
  },
  {
    id: 'ribbon-label-typesetting',
    task:
      route +
      '带内“流量”按累计长度放在四分之一处，侧向显式改为底部，禁止自动折行，超出两行用省略号。起点端帽文字“入口”允许折行，只保留一行并裁剪。',
    expected: centerline({
      width,
      label: {
        text: '流量',
        positionMode: 'length',
        position: 0.25,
        placement: 'inside',
        side: 'bottom',
        textWrap: 'nowrap',
        textOverflow: { mode: 'ellipsis', maxLines: 2 },
      },
      start: { label: { text: '入口', textWrap: 'wrap', textOverflow: { mode: 'clip', maxLines: 1 } } },
    }),
  },
  {
    id: 'ribbon-identity-animation',
    task: route + '给同级协调使用的键命名为 flow，不设图形标识。整体不透明度用 800 毫秒从 0 变成 1，只写首尾两帧。',
    expected: {
      ...band,
      key: 'flow',
      animations: [
        {
          property: 'opacity',
          duration: 800,
          keyframes: [
            { at: 0, value: 0 },
            { at: 1, value: 1 },
          ],
        },
      ],
    },
    mustOmit: ['id'],
  },
  {
    id: 'ribbon-dot-paint',
    task:
      route +
      '带面用点状图案，点半径 2，点的填充写 red，轮廓写 blue。图案内部用奇偶规则、整体透明度 0.6、小号阴影和正片叠底，不改变带子本身的透明度。',
    expected: {
      ...band,
      style: {
        fill: {
          kind: 'pattern',
          shape: 'dots',
          radius: 2,
          fill: 'red',
          stroke: 'blue',
          fillRule: 'evenodd',
          opacity: 0.6,
          shadow: 'sm',
          blendMode: 'multiply',
        },
      },
    },
  },
  {
    id: 'ribbon-gradient-motif',
    task:
      route + '带面采用点状图案，每个点从 red 到 blue 线性渐变，起止色标放在 0 和 1。不要把渐变直接施加到整个带面。',
    expected: {
      ...band,
      style: {
        fill: {
          kind: 'pattern',
          shape: 'dots',
          fill: {
            kind: 'linearGradient',
            stops: [
              { offset: 0, color: 'red' },
              { offset: 1, color: 'blue' },
            ],
          },
        },
      },
    },
  },
  {
    id: 'ribbon-grid-override',
    task: route + '带面用网格，只把水平网格线的描边设为 red、不透明度 0.4、小号阴影、正片叠底。垂直线保留原样。',
    expected: {
      ...band,
      style: {
        fill: {
          kind: 'pattern',
          shape: 'grid',
          horizontalStyle: { stroke: 'red', opacity: 0.4, shadow: 'sm', blendMode: 'multiply' },
        },
      },
    },
  },
  {
    id: 'ribbon-arrow-mark',
    task:
      route +
      '用 diamond 作为起点箭头，以奇偶规则填充；中途一半处放 diamond 标记，显式用非零环绕规则。不要改路径填充。',
    expected: {
      ...band,
      arrow: { start: { shape: 'diamond', fillRule: 'evenodd' } },
      marks: [{ shape: 'diamond', pos: 0.5, fillRule: 'nonzero' }],
    },
  },
  {
    id: 'ribbon-nested-direction',
    task:
      route +
      '终点截面用极坐标描述。以 (2,3) 为基点先沿 0° 走 4，得到新原点，再从那里沿 90° 走 5。保留两层极坐标，不换算。',
    expected: centerline({
      width,
      end: { direction: { origin: { origin: [2, 3], angle: 0, radius: 4 }, angle: 90, radius: 5 } },
    }),
  },
];
