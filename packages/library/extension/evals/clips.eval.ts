import { resolveClip, resolveClipRegistry } from '@retikz/core';
import type { IRClip } from '@retikz/core';

import {
  CircleClipSchema,
  EllipseClipSchema,
  PolygonClipSchema,
  CompoundClipSchema,
  PathClipSchema,
  extensionClipDefinitions,
} from '../src';
import { subject } from './subject';

const clipRegistry = resolveClipRegistry(extensionClipDefinitions);
function validateChildren(clip: IRClip): void {
  const binding = resolveClip(clip, { clipRegistry });
  if (binding.definition.kind === 'compound') {
    for (const child of CompoundClipSchema.parse(binding.params).params.children) validateChildren(child);
  }
}

const circleClip = subject(CircleClipSchema, [
  {
    id: 'circle-clip-1',
    task: '圆心 (-3,4)，直径 10。',
    expected: {
      kind: 'circle',
      params: {
        cx: -3,
        cy: 4,
        r: 5,
      },
    },
  },
  {
    id: 'circle-clip-2',
    task: '圆心 (4,-3)，半径 10。',
    expected: {
      kind: 'circle',
      params: {
        cx: 4,
        cy: -3,
        r: 10,
      },
    },
  },
]);

const ellipseClip = subject(EllipseClipSchema, [
  {
    id: 'ellipse-clip-1',
    task: '以 (2,3) 为中心，全宽 20、全高 6。',
    expected: {
      kind: 'ellipse',
      params: {
        cx: 2,
        cy: 3,
        rx: 10,
        ry: 3,
      },
    },
  },
  {
    id: 'ellipse-clip-2',
    task: '以 (2,3) 为中心，全宽 6、全高 20。',
    expected: {
      kind: 'ellipse',
      params: {
        cx: 2,
        cy: 3,
        rx: 3,
        ry: 10,
      },
    },
  },
]);

const polygonClip = subject(PolygonClipSchema, [
  {
    id: 'polygon-clip-1',
    task: '依次连接 (0,0)、(8,0)、(1,6)，不重复首点。',
    expected: {
      kind: 'polygon',
      params: {
        points: [
          [0, 0],
          [8, 0],
          [1, 6],
        ],
      },
    },
  },
  {
    id: 'polygon-clip-2',
    task: '依次连接 (0,0)、(1,6)、(8,0)，不重复首点。',
    expected: {
      kind: 'polygon',
      params: {
        points: [
          [0, 0],
          [1, 6],
          [8, 0],
        ],
      },
    },
  },
]);

export const compoundClip = subject(
  CompoundClipSchema,
  [
    {
      id: 'compound-nested',
      task: '外组按奇偶裁剪，内含一个非零环绕子组。子组只放一项已注册的 circle 操作，原样传递参数 cx=1、cy=2、r=4。',
      expected: {
        kind: 'compound',
        params: {
          fillRule: 'evenodd',
          children: [
            {
              kind: 'compound',
              params: { fillRule: 'nonzero', children: [{ kind: 'circle', params: { cx: 1, cy: 2, r: 4 } }] },
            },
          ],
        },
      },
    },
    {
      id: 'compound-clip-1',
      task: '组合两个矩形，按从左到右顺序，左上角分别 (0,0)、(5,0)，都宽 10 高 8；组合区域采用奇偶规则。',
      expected: {
        kind: 'compound',
        params: {
          children: [
            {
              kind: 'rect',
              params: {
                x: 0,
                y: 0,
                width: 10,
                height: 8,
              },
            },
            {
              kind: 'rect',
              params: {
                x: 5,
                y: 0,
                width: 10,
                height: 8,
              },
            },
          ],
          fillRule: 'evenodd',
        },
      },
    },
    {
      id: 'compound-clip-2',
      task: '组合两个矩形，按从左到右顺序，左上角分别 (0,0)、(5,0)，都宽 10 高 8；组合区域采用非零环绕规则。',
      expected: {
        kind: 'compound',
        params: {
          children: [
            {
              kind: 'rect',
              params: {
                x: 0,
                y: 0,
                width: 10,
                height: 8,
              },
            },
            {
              kind: 'rect',
              params: {
                x: 5,
                y: 0,
                width: 10,
                height: 8,
              },
            },
          ],
          fillRule: 'nonzero',
        },
      },
    },
  ],
  {
    validateBindings: input => input.params.children.forEach(validateChildren),
  },
);

const pathClip = subject(PathClipSchema, [
  {
    id: 'path-clip-1',
    task: '移动到原点，连线到 (3,2)，经单控制点 (4,8) 到 (6,2)，再经 (7,3)、(9,4) 两控制点到 (10,1)，闭合。整体用奇偶规则。',
    expected: {
      kind: 'path',
      params: {
        commands: [
          {
            kind: 'move',
            to: [0, 0],
          },
          {
            kind: 'line',
            to: [3, 2],
          },
          {
            kind: 'quad',
            control: [4, 8],
            to: [6, 2],
          },
          {
            kind: 'cubic',
            control1: [7, 3],
            control2: [9, 4],
            to: [10, 1],
          },
          {
            kind: 'close',
          },
        ],
        fillRule: 'evenodd',
      },
    },
  },
  {
    id: 'path-clip-2',
    task: '依次记录两段逆时针弧：圆心 (1,2)、半径 3、从 90° 到 0°；椭圆中心 (8,2)、横纵半轴 5 和 3、旋转 30°、从 60° 到 20°。不设填充规则。',
    expected: {
      kind: 'path',
      params: {
        commands: [
          {
            kind: 'arc',
            center: [1, 2],
            radius: 3,
            startAngle: 90,
            endAngle: 0,
            counterClockwise: true,
          },
          {
            kind: 'ellipseArc',
            center: [8, 2],
            radiusX: 5,
            radiusY: 3,
            rotation: 30,
            startAngle: 60,
            endAngle: 20,
            counterClockwise: true,
          },
        ],
      },
    },
  },
]);

export const clipSuites = [circleClip, ellipseClip, polygonClip, compoundClip, pathClip];
