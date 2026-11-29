import { assert, describe, expect, it } from 'vitest';

import type {
  IRAnimationTrack,
  ClipResource,
  IRScene,
  PathCommand,
  ScenePrimitive,
  SceneResources,
  TextPrimitive,
} from '../../../../core/src';
import { defineArrow } from '../../../../core/src';
import { calculateBoundsOfPrimitives } from '../../../../core/src/compile/scene/bounds-visual';
import { compileTestResult } from '../../helpers/compilation';

const boundsOf = (primitives: ReadonlyArray<ScenePrimitive>, resources: SceneResources = { paints: [], clips: [] }) =>
  calculateBoundsOfPrimitives(primitives, resources);

it('箭头中的已度量文本和裁剪共同决定可视边界', () => {
  const text: TextPrimitive = {
    type: 'text',
    x: 0,
    y: 0,
    lines: [{ text: 'wide' }],
    fontSize: 8,
    lineHeight: 8,
    measuredWidth: 20,
    measuredHeight: 8,
    align: 'start',
    baseline: 'top',
    fill: 'black',
  };
  const path = (content: ScenePrimitive): ScenePrimitive => ({
    type: 'path',
    commands: [
      { kind: 'move', to: [20, 20] },
      { kind: 'line', to: [30, 20] },
    ],
    stroke: 'black',
    strokeWidth: 1,
    arrowEnd: { shape: 'text', baseSize: 10, refX: 0, markerWidth: 10, markerHeight: 10, marker: [content] },
  });
  const full = boundsOf([path(text)]);
  const clipped = boundsOf([path({ type: 'group', clipRef: 'window', children: [text] })], {
    paints: [],
    clips: [
      {
        kind: 'clip',
        id: 'window',
        path: {
          fillRule: 'nonzero',
          commands: [
            { kind: 'move', to: [0, 0] },
            { kind: 'line', to: [5, 0] },
            { kind: 'line', to: [5, 10] },
            { kind: 'line', to: [0, 10] },
            { kind: 'close' },
          ],
        },
      },
    ],
  });
  assert(full !== undefined && clipped !== undefined);
  expect(full.x + full.width).toBe(50);
  expect(clipped.x + clipped.width).toBe(35);
  expect(full.y).toBe(15);
});

describe('规范的视觉边界', () => {
  it.each<{ baseline: TextPrimitive['baseline']; y: number }>([
    { baseline: 'alphabetic', y: 20 },
    { baseline: 'top', y: 30 },
    { baseline: 'middle', y: 13 },
    { baseline: 'bottom', y: -4 },
  ])('通过 $baseline 锚点定位多行文本', ({ baseline, y }) => {
    expect(
      boundsOf([
        {
          type: 'text',
          x: 20,
          y: 30,
          lines: [{ text: 'first' }, { text: 'second' }, { text: 'third' }],
          fontSize: 16,
          align: 'middle',
          baseline,
          lineHeight: 12,
          measuredWidth: 40,
          measuredHeight: 34,
          fill: '#000',
        },
      ]),
    ).toEqual({ x: 0, y, width: 40, height: 34 });
  });

  it('使用测量的 Text 对齐和基线，无需重新测量', () => {
    expect(
      boundsOf([
        {
          type: 'text',
          x: 20,
          y: 30,
          lines: [{ text: 'ignored geometry' }],
          fontSize: 16,
          align: 'middle',
          baseline: 'alphabetic',
          lineHeight: 12,
          measuredWidth: 40,
          measuredHeight: 10,
          fill: '#000',
        },
      ]),
    ).toEqual({ x: 0, y: 20, width: 40, height: 10 });
  });

  it('使用闭合形式 AABB 来旋转椭圆和椭圆弧', () => {
    const ellipse = boundsOf([
      {
        type: 'ellipse',
        cx: 0,
        cy: 0,
        rx: 10,
        ry: 5,
        rotate: 90,
        fill: '#f00',
      },
    ]);
    const ellipseArc = boundsOf([
      {
        type: 'path',
        commands: [
          {
            kind: 'ellipseArc',
            center: [0, 0],
            radiusX: 10,
            radiusY: 5,
            rotation: 30,
            startAngle: 0,
            endAngle: 15,
          },
        ],
        fill: '#f00',
      },
    ]);

    assert(ellipse !== undefined && ellipseArc !== undefined);
    expect(ellipse.x).toBeCloseTo(-5);
    expect(ellipse.y).toBeCloseTo(-10);
    expect(ellipse.width).toBeCloseTo(10);
    expect(ellipse.height).toBeCloseTo(20);
    // 0° 到 15° 这段弧的 x 单调递减、y 单调递增，边界由两个端点决定
    const end = Math.PI / 12;
    const rotation = Math.PI / 6;
    const endX = 10 * Math.cos(end) * Math.cos(rotation) - 5 * Math.sin(end) * Math.sin(rotation);
    const endY = 10 * Math.cos(end) * Math.sin(rotation) + 5 * Math.sin(end) * Math.cos(rotation);
    expect(ellipseArc.x).toBeCloseTo(endX);
    expect(ellipseArc.y).toBeCloseTo(5);
    expect(ellipseArc.width).toBeCloseTo(10 * Math.cos(rotation) - endX);
    expect(ellipseArc.height).toBeCloseTo(endY - 5);
  });

  it('采用曲线极值和规范斜接限制', () => {
    expect(
      boundsOf([
        {
          type: 'path',
          commands: [
            { kind: 'move', to: [0, 0] },
            {
              kind: 'cubic',
              control1: [0, 100],
              control2: [100, 100],
              to: [100, 0],
            },
          ],
          fill: '#f00',
        },
      ]),
    ).toEqual({ x: 0, y: 0, width: 100, height: 75 });

    expect(
      boundsOf([
        {
          type: 'path',
          commands: [
            { kind: 'move', to: [0, 0] },
            { kind: 'line', to: [10, 0] },
          ],
          stroke: '#000',
          strokeWidth: 2,
          lineJoin: 'miter',
        },
      ]),
    ).toEqual({ x: -10, y: -10, width: 30, height: 20 });
  });

  it('使用固定状态，同时忽略动画轨道和非斜接帽变体', () => {
    const animation: IRAnimationTrack = {
      property: 'scaleX',
      keyframes: [
        { at: 0, value: 1 },
        { at: 1, value: 100 },
      ],
      duration: 1000,
    };
    const primitive: ScenePrimitive = {
      type: 'path',
      commands: [
        { kind: 'move', to: [0, 0] },
        { kind: 'line', to: [10, 0] },
      ],
      stroke: '#000',
      lineCap: 'square',
      lineJoin: 'round',
      animations: [animation],
    };

    expect(boundsOf([primitive])).toEqual({ x: -0.5, y: -0.5, width: 11, height: 1 });
    expect(boundsOf([{ ...primitive, animations: undefined }])).toEqual(boundsOf([primitive]));
  });

  it('应用规范阴影扩展并抑制显式零不透明度', () => {
    expect(
      boundsOf([
        {
          type: 'rect',
          x: 0,
          y: 0,
          width: 20,
          height: 10,
          fill: '#f00',
          shadow: {
            offsetX: -10,
            offsetY: 8,
            blur: 2,
            color: '#000',
          },
        },
      ]),
    ).toEqual({ x: -12, y: -2, width: 34, height: 22 });

    expect(
      boundsOf([
        {
          type: 'rect',
          x: 0,
          y: 0,
          width: 20,
          height: 10,
          fill: '#f00',
          opacity: 0,
        },
      ]),
    ).toBeUndefined();
  });

  it('当所属路径的不透明度为零时，抑制箭头标记边界', () => {
    expect(
      boundsOf([
        {
          type: 'path',
          commands: [
            { kind: 'move', to: [0, 0] },
            { kind: 'line', to: [20, 0] },
          ],
          stroke: '#000',
          opacity: 0,
          arrowEnd: {
            shape: 'test',
            baseSize: 10,
            refX: 0,
            markerWidth: 6,
            markerHeight: 6,
            marker: [
              {
                type: 'path',
                commands: [
                  { kind: 'move', to: [0, 0] },
                  { kind: 'line', to: [10, 5] },
                  { kind: 'line', to: [0, 10] },
                  { kind: 'close' },
                ],
                fill: { kind: 'contextStroke' },
              },
            ],
          },
        },
      ]),
    ).toBeUndefined();
  });

  it('计算路径视觉边界时使用端点重叠命令', () => {
    const arrow = defineArrow({
      name: 'empty-overlap-probe',
      baseSize: 10,
      backX: 0,
      tipX: 8,
      lineContactX: 2,
      emit: () => [],
    });

    const maxX = (endpointOverlap: number) => {
      const ir: IRScene = {
        version: 1,
        type: 'scene',
        children: [
          {
            type: 'path',
            arrow: { end: { shape: 'empty-overlap-probe', length: 10, width: 10, endpointOverlap } },
            children: [
              { type: 'step', kind: 'move', to: [0, 0] },
              { type: 'step', kind: 'line', to: [100, 0] },
            ],
          },
        ],
      };
      const scene = compileTestResult(ir, { arrows: [arrow], padding: 0 }).scene;
      const bounds = boundsOf(scene.primitives, scene.resources);

      assert(bounds !== undefined);
      return bounds.x + bounds.width;
    };

    expect(maxX(1) - maxX(0)).toBeCloseTo(7.5, 8);
  });

  it('在组局部坐标中进行裁剪，然后应用变换', () => {
    expect(
      boundsOf(
        [
          {
            type: 'group',
            clipRef: 'clip-1',
            transforms: [{ kind: 'translate', x: 5, y: 7 }],
            children: [
              {
                type: 'rect',
                x: -10,
                y: -10,
                width: 20,
                height: 20,
                fill: '#f00',
              },
            ],
          },
        ],
        {
          paints: [],
          clips: [
            {
              kind: 'clip',
              id: 'clip-1',
              path: {
                commands: [
                  { kind: 'move', to: [0, 0] },
                  { kind: 'line', to: [5, 0] },
                  { kind: 'line', to: [5, 5] },
                  { kind: 'line', to: [0, 5] },
                  { kind: 'close' },
                ],
                fillRule: 'nonzero',
              },
            },
          ],
        },
      ),
    ).toEqual({ x: 5, y: 7, width: 5, height: 5 });
  });

  it.each([
    {
      name: 'move only',
      commands: [{ kind: 'move', to: [1, 2] }],
    },
    {
      name: 'zero width',
      commands: [
        { kind: 'move', to: [1, 2] },
        { kind: 'line', to: [1, 2] },
        { kind: 'line', to: [1, 6] },
        { kind: 'line', to: [1, 6] },
        { kind: 'close' },
      ],
    },
    {
      name: 'zero height',
      commands: [
        { kind: 'move', to: [1, 2] },
        { kind: 'line', to: [5, 2] },
        { kind: 'line', to: [5, 2] },
        { kind: 'line', to: [1, 2] },
        { kind: 'close' },
      ],
    },
  ] satisfies Array<{ name: string; commands: Array<PathCommand> }>)(
    '将 $name 裁剪路径视为空填充区域',
    ({ commands }) => {
      expect(
        boundsOf(
          [
            {
              type: 'group',
              clipRef: 'clip-1',
              children: [{ type: 'rect', x: -10, y: -10, width: 20, height: 20, fill: '#f00' }],
            },
          ],
          { paints: [], clips: [{ kind: 'clip', id: 'clip-1', path: { commands, fillRule: 'nonzero' } }] },
        ),
      ).toBeUndefined();
    },
  );

  it('共享裁剪的分组交集不会缩小其它分组可用的裁剪范围', () => {
    const primitives: Array<ScenePrimitive> = [1, 6].map(position => ({
      type: 'group',
      clipRef: 'window',
      children: [{ type: 'rect', x: position, y: position, width: 2, height: 2, fill: '#f00' }],
    }));
    const resources: SceneResources = {
      paints: [],
      clips: [
        {
          kind: 'clip',
          id: 'window',
          path: {
            fillRule: 'nonzero',
            commands: [
              { kind: 'move', to: [0, 0] },
              { kind: 'line', to: [10, 0] },
              { kind: 'line', to: [10, 10] },
              { kind: 'line', to: [0, 10] },
              { kind: 'close' },
            ],
          },
        },
      ],
    };
    const before = structuredClone(resources);

    expect(boundsOf(primitives, resources)).toEqual({ x: 1, y: 1, width: 7, height: 7 });
    expect(resources).toEqual(before);
  });

  it('再次求值读取当前裁剪资源，不沿用上次同名资源的边界', () => {
    const createClip = (size: number): ClipResource => ({
      kind: 'clip',
      id: 'window',
      path: {
        fillRule: 'nonzero',
        commands: [
          { kind: 'move', to: [0, 0] },
          { kind: 'line', to: [size, 0] },
          { kind: 'line', to: [size, size] },
          { kind: 'line', to: [0, size] },
          { kind: 'close' },
        ],
      },
    });
    const clips = [createClip(10)];
    const resources: SceneResources = { paints: [], clips };
    const primitives: Array<ScenePrimitive> = [
      {
        type: 'group',
        clipRef: 'window',
        children: [{ type: 'rect', x: 0, y: 0, width: 20, height: 20, fill: '#f00' }],
      },
    ];

    expect(boundsOf(primitives, resources)).toEqual({ x: 0, y: 0, width: 10, height: 10 });
    clips[0] = createClip(4);
    expect(boundsOf(primitives, resources)).toEqual({ x: 0, y: 0, width: 4, height: 4 });
  });

  it('没有可见内容时返回 undefined', () => {
    const bounds = boundsOf([]);

    expect(bounds).toBeUndefined();
  });
});
