import type { Scene, ScenePrimitive } from '@retikz/core';
import { defineArrow } from '@retikz/core';
import { describe, expect, it, vi } from 'vitest';

import { hitTest } from '../../src/canvas';
import { compileTestResult } from '../helpers/compilation';

/**
 * Canvas 水合 hitTest：逆 z-order + fill/stroke 区分 + group 祖先 id
 * @description hitTest 无逐图元 DOM，靠把每个图元几何重建进一个 2D context 后调 isPointInPath /
 *   isPointInStroke 点测。本测试注入一个「几何忠实」的 2D context 充当原生 canvas：记录子路径并按
 *   even-odd / nonzero 射线法回答 isPointInPath、按点到线段距离回答 isPointInStroke——只提供 canvas 原语，
 *   hitTest 自身的「选哪个图元 / z-order / 祖先 id / 容差」逻辑仍真实受测。
 *   stub 阶段 hitTest 恒返回 null，断言此刻预期 fail
 */

type Pt = [number, number];

type SubPath = {
  points: Array<Pt>;
  closed: boolean;
};

/**
 * 几何忠实的 2D context test harness：足够支撑 hitTest 的路径构建 + 点测
 * @description 记录 moveTo/lineTo/rect/arc/ellipse/bezierCurveTo/quadraticCurveTo 为折线子路径；
 *   transform（translate/rotate/scale/setTransform）按仿射矩阵应用到落点；isPointInPath 用射线法、
 *   isPointInStroke 用点到线段距离（含 lineWidth/2）。曲线 / 弧采样成折线（命中判定够用）
 */
const createGeometryContext = (): CanvasRenderingContext2D => {
  let subPaths: Array<SubPath> = [];
  let current: SubPath | null = null;
  let cursor: Pt = [0, 0];

  // 仿射矩阵 [a, b, c, d, e, f]：x' = a*x + c*y + e，y' = b*x + d*y + f
  let matrix: [number, number, number, number, number, number] = [1, 0, 0, 1, 0, 0];
  const stack: Array<[number, number, number, number, number, number]> = [];
  let lineWidth = 1;

  const apply = (x: number, y: number): Pt => {
    const [a, b, c, d, e, f] = matrix;
    return [a * x + c * y + e, b * x + d * y + f];
  };

  const multiply = (m: [number, number, number, number, number, number]): void => {
    const [a, b, c, d, e, f] = matrix;
    const [a2, b2, c2, d2, e2, f2] = m;
    matrix = [
      a * a2 + c * b2,
      b * a2 + d * b2,
      a * c2 + c * d2,
      b * c2 + d * d2,
      a * e2 + c * f2 + e,
      b * e2 + d * f2 + f,
    ];
  };

  const ensure = (): SubPath => {
    if (current === null) {
      current = { points: [cursor], closed: false };
      subPaths.push(current);
    }

    return current;
  };

  const ctx = {
    get lineWidth() {
      return lineWidth;
    },
    set lineWidth(v: number) {
      lineWidth = v;
    },
    beginPath(): void {
      subPaths = [];
      current = null;
    },
    closePath(): void {
      if (current) current.closed = true;
    },
    moveTo(x: number, y: number): void {
      cursor = apply(x, y);
      current = { points: [cursor], closed: false };
      subPaths.push(current);
    },
    lineTo(x: number, y: number): void {
      cursor = apply(x, y);
      ensure().points.push(cursor);
    },
    rect(x: number, y: number, w: number, h: number): void {
      const p: SubPath = {
        points: [apply(x, y), apply(x + w, y), apply(x + w, y + h), apply(x, y + h)],
        closed: true,
      };
      subPaths.push(p);
      current = null;
    },
    quadraticCurveTo(cx: number, cy: number, x: number, y: number): void {
      const sp = ensure();
      const from = cursor;
      const ctrl = apply(cx, cy);
      const to = apply(x, y);

      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const mt = 1 - t;
        sp.points.push([
          mt * mt * from[0] + 2 * mt * t * ctrl[0] + t * t * to[0],
          mt * mt * from[1] + 2 * mt * t * ctrl[1] + t * t * to[1],
        ]);
      }

      cursor = to;
    },
    bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void {
      const sp = ensure();
      const from = cursor;
      const c1 = apply(c1x, c1y);
      const c2 = apply(c2x, c2y);
      const to = apply(x, y);

      for (let i = 1; i <= 12; i++) {
        const t = i / 12;
        const mt = 1 - t;
        sp.points.push([
          mt * mt * mt * from[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t * t * t * to[0],
          mt * mt * mt * from[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t * t * t * to[1],
        ]);
      }

      cursor = to;
    },
    arc(cx: number, cy: number, r: number, start: number, end: number): void {
      const sp = ensure();
      const steps = 24;

      for (let i = 0; i <= steps; i++) {
        const ang = start + ((end - start) * i) / steps;
        sp.points.push(apply(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r));
      }

      sp.closed = true;
    },
    ellipse(cx: number, cy: number, rx: number, ry: number, rot: number, start: number, end: number): void {
      const sp = ensure();
      const steps = 24;

      for (let i = 0; i <= steps; i++) {
        const ang = start + ((end - start) * i) / steps;
        const ex = Math.cos(ang) * rx;
        const ey = Math.sin(ang) * ry;
        const rx2 = ex * Math.cos(rot) - ey * Math.sin(rot);
        const ry2 = ex * Math.sin(rot) + ey * Math.cos(rot);
        sp.points.push(apply(cx + rx2, cy + ry2));
      }

      sp.closed = true;
    },
    save(): void {
      stack.push([...matrix]);
    },
    restore(): void {
      const m = stack.pop();
      if (m) matrix = m;
    },
    translate(x: number, y: number): void {
      multiply([1, 0, 0, 1, x, y]);
    },
    rotate(a: number): void {
      multiply([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]);
    },
    scale(x: number, y: number): void {
      multiply([x, 0, 0, y, 0, 0]);
    },
    setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void {
      matrix = [a, b, c, d, e, f];
    },
    setLineDash(): void {},
    clip(): void {},
    fill(): void {},
    stroke(): void {},
    isPointInPath(px: number, py: number): boolean {
      // 射线法（even-odd）对所有闭合子路径求并集
      let inside = false;

      for (const sp of subPaths) {
        const pts = sp.points;
        if (pts.length < 3) continue;

        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const xi = pts[i][0];
          const yi = pts[i][1];
          const xj = pts[j][0];
          const yj = pts[j][1];
          const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
          if (intersect) inside = !inside;
        }
      }

      return inside;
    },
    isPointInStroke(px: number, py: number): boolean {
      const half = lineWidth / 2;

      for (const sp of subPaths) {
        const pts = sp.points;
        const limit = sp.closed ? pts.length : pts.length - 1;

        for (let i = 0; i < limit; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          const len2 = dx * dx + dy * dy;
          const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / len2));
          const cx = a[0] + t * dx;
          const cy = a[1] + t * dy;
          const dist = Math.hypot(px - cx, py - cy);
          if (dist <= half) return true;
        }
      }

      return false;
    },
  };

  return ctx as unknown as CanvasRenderingContext2D;
};

const ctx = (): CanvasRenderingContext2D => createGeometryContext();

describe('Canvas 命中测试', () => {
  it('hit-top-of-overlap：两个重叠 rect，点落重叠区 → 返回上层（逆 z-order）id', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [
        { type: 'rect', id: 'lower', x: 0, y: 0, width: 50, height: 50, fill: '#f00' },
        { type: 'rect', id: 'upper', x: 25, y: 25, width: 50, height: 50, fill: '#00f' },
      ],
    };

    expect(hitTest(scene, { x: 30, y: 30 }, { context2d: ctx() })).toBe('upper');
  });

  it('hit-only-lower-area：点落仅下层覆盖区 → 返回下层 id', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [
        { type: 'rect', id: 'lower', x: 0, y: 0, width: 50, height: 50, fill: '#f00' },
        { type: 'rect', id: 'upper', x: 25, y: 25, width: 50, height: 50, fill: '#00f' },
      ],
    };

    expect(hitTest(scene, { x: 5, y: 5 }, { context2d: ctx() })).toBe('lower');
  });

  it('fill-none-stroke-only：fill=none 的 path，填充区内不命中、描边线命中（含 tolerance）', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [
        {
          type: 'path',
          id: 'ring',
          commands: [
            { kind: 'move', to: [20, 20] },
            { kind: 'line', to: [80, 20] },
            { kind: 'line', to: [80, 80] },
            { kind: 'line', to: [20, 80] },
            { kind: 'close' },
          ],
          fill: 'none',
          stroke: '#000',
          strokeWidth: 4,
        },
      ],
    };

    // 中心落在「填充区」但 fill=none → 不命中
    expect(hitTest(scene, { x: 50, y: 50 }, { context2d: ctx() })).toBeNull();

    // 落在上边描边线上（含 strokeWidth/2 容差）→ 命中
    expect(hitTest(scene, { x: 50, y: 20 }, { context2d: ctx() })).toBe('ring');
  });

  it('stroke-tolerance-option：strokeTolerance 加宽命中带，临界点命中', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [
        {
          type: 'path',
          id: 'line',
          commands: [
            { kind: 'move', to: [10, 50] },
            { kind: 'line', to: [90, 50] },
          ],
          fill: 'none',
          stroke: '#000',
          strokeWidth: 2,
        },
      ],
    };

    // 距线 4 units：默认 strokeWidth/2=1 容差不命中，给足 tolerance 后命中
    expect(hitTest(scene, { x: 50, y: 54 }, { context2d: ctx() })).toBeNull();
    expect(hitTest(scene, { x: 50, y: 54 }, { context2d: ctx(), strokeTolerance: 5 })).toBe('line');
  });

  it('显式零线宽路径即使提供 strokeTolerance 也不命中描边与端点箭头', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [
        {
          type: 'path',
          id: 'zero-stroke',
          commands: [
            { kind: 'move', to: [10, 50] },
            { kind: 'line', to: [90, 50] },
          ],
          fill: 'none',
          stroke: '#000',
          strokeWidth: 0,
          arrowEnd: {
            shape: 'test',
            baseSize: 10,
            refX: 10,
            markerWidth: 10,
            markerHeight: 10,
            marker: [{ type: 'rect', x: 0, y: 0, width: 10, height: 10, fill: '#000' }],
          },
        },
      ],
    };

    expect(hitTest(scene, { x: 50, y: 50 }, { context2d: ctx(), strokeTolerance: 5 })).toBeNull();
    expect(hitTest(scene, { x: 88, y: 50 }, { context2d: ctx(), strokeTolerance: 5 })).toBeNull();
  });

  it('nested-group-id：命中 GroupPrimitive 子图元 → 返回最近 id-bearing 祖先（group）id', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [
        {
          type: 'group',
          id: 'scope1',
          transforms: [{ kind: 'translate', x: 10, y: 10 }],
          children: [{ type: 'rect', x: 0, y: 0, width: 30, height: 30, fill: '#0f0' }],
        },
      ],
    };

    // group translate(10,10) → 子 rect 在 [10,10]~[40,40]；点 (20,20) 命中子 rect → 归到 group id
    expect(hitTest(scene, { x: 20, y: 20 }, { context2d: ctx() })).toBe('scope1');
  });

  it('miss-returns-null：点落空白处 → null', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [{ type: 'rect', id: 'a', x: 0, y: 0, width: 20, height: 20, fill: '#f00' }],
    };

    expect(hitTest(scene, { x: 90, y: 90 }, { context2d: ctx() })).toBeNull();
  });

  it('hit-on-unidentified-prim-returns-null：命中无 id 且无 id-bearing 祖先的图元 → null', () => {
    const scene: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [{ type: 'rect', x: 0, y: 0, width: 20, height: 20, fill: '#f00' }],
    };

    expect(hitTest(scene, { x: 10, y: 10 }, { context2d: ctx() })).toBeNull();
  });

  it('居中标签中断使真实描边间隙不可命中，而可见片段保留其所属模块 ID', () => {
    const scene = compileTestResult(
      {
        version: 1,
        type: 'scene',
        children: [
          {
            type: 'path',
            id: 'edge',
            label: { text: 'gap', sloped: true },
            children: [
              { type: 'step', kind: 'move', to: [0, 0] },
              { type: 'step', kind: 'line', to: [100, 0] },
            ],
            style: { stroke: '#13579b' },
          },
        ],
      },
      { measureText: () => ({ width: 20, height: 10 }) },
    ).scene;

    expect(hitTest(scene, { x: 20, y: 0 }, { context2d: ctx() })).toBe('edge');
    expect(hitTest(scene, { x: 50, y: 0 }, { context2d: ctx() })).toBeNull();
    expect(hitTest(scene, { x: 80, y: 0 }, { context2d: ctx() })).toBe('edge');
  });

  it('端点箭头重叠使扩展的 Scene 描边可命中，无需渲染器特定的放置', () => {
    const arrow = defineArrow({
      name: 'empty-overlap-probe',
      baseSize: 10,
      backX: 0,
      tipX: 8,
      lineContactX: 2,
      emit: () => [],
    });
    const compile = (endpointOverlap: number): Scene =>
      compileTestResult(
        {
          version: 1,
          type: 'scene',
          children: [
            {
              type: 'path',
              id: 'edge',
              arrow: { end: { shape: 'empty-overlap-probe', length: 10, width: 10, scale: 2, endpointOverlap } },
              children: [
                { type: 'step', kind: 'move', to: [0, 0] },
                { type: 'step', kind: 'line', to: [100, 0] },
              ],
              style: { stroke: '#13579b' },
            },
          ],
        },
        { arrows: [arrow], padding: 0 },
      ).scene;

    expect(hitTest(compile(0), { x: 102, y: 0 }, { context2d: ctx() })).toBeNull();
    expect(hitTest(compile(1), { x: 102, y: 0 }, { context2d: ctx() })).toBe('edge');
  });
});

describe('Scene 禁用命中', () => {
  it('匿名装饰不命中祖先，禁用 group 排除整个子树并穿透到下方内容', () => {
    const base: Scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 100, height: 100 },
      primitives: [
        { type: 'rect', id: 'below', x: 0, y: 0, width: 100, height: 100, fill: 'red' },
        {
          type: 'group',
          id: 'scope',
          children: [{ type: 'rect', pointerEvents: 'none', x: 0, y: 0, width: 100, height: 100, fill: 'blue' }],
        },
        {
          type: 'group',
          pointerEvents: 'none',
          children: [{ type: 'rect', id: 'hidden-target', x: 0, y: 0, width: 100, height: 100, fill: 'green' }],
        },
      ],
    };

    expect(hitTest(base, { x: 50, y: 50 }, { context2d: createGeometryContext() })).toBe('below');
  });
});

it.each<ScenePrimitive>([
  { type: 'rect', id: 'local', x: 0, y: 0, width: 10, height: 10, fill: 'red' },
  {
    type: 'text',
    id: 'local',
    x: 0,
    y: 0,
    lines: [{ text: 'A' }],
    fontSize: 10,
    lineHeight: 10,
    measuredWidth: 10,
    measuredHeight: 10,
    align: 'start',
    baseline: 'top',
    fill: 'red',
  },
])('箭头 $type 内容命中其宿主并排除禁用的本地子树', content => {
  const scene: Scene = {
    resources: { paints: [], clips: [] },
    animations: [],
    layout: { x: 0, y: 0, width: 100, height: 100 },
    primitives: [
      {
        type: 'path',
        id: 'host',
        fill: 'none',
        stroke: 'black',
        strokeWidth: 1,
        commands: [
          { kind: 'move', to: [0, 20] },
          { kind: 'line', to: [30, 20] },
        ],
        arrowEnd: { shape: 'test', baseSize: 10, refX: 10, markerWidth: 10, markerHeight: 10, marker: [content] },
      },
    ],
  };
  const options = { context2d: createGeometryContext() };
  expect(hitTest(scene, { x: 25, y: 23 }, options)).toBe('host');
  scene.primitives = scene.primitives.map(primitive =>
    primitive.type === 'path' && primitive.arrowEnd
      ? {
          ...primitive,
          arrowEnd: { ...primitive.arrowEnd, marker: [{ ...content, pointerEvents: 'none' }] },
        }
      : primitive,
  );
  expect(hitTest(scene, { x: 25, y: 23 }, options)).toBeNull();
});

it('普通标记命中宿主，局部 id 不创建独立目标，禁用内容可穿透', () => {
  const compile = (disabled: boolean) =>
    compileTestResult(
      {
        type: 'scene',
        version: 1,
        children: [
          {
            type: 'path',
            id: 'edge',
            style: { stroke: 'none' },
            children: [
              { type: 'step', kind: 'move', to: [0, 0] },
              { type: 'step', kind: 'line', to: [100, 0] },
            ],
            marks: [{ pos: 0.5, shape: 'box' }],
          },
        ],
      },
      {
        marks: [
          {
            name: 'box',
            anchor: [0, 0],
            emit: () => [
              {
                type: 'rect',
                id: 'local',
                x: -5,
                y: -5,
                width: 10,
                height: 10,
                fill: 'red',
                ...(disabled ? { pointerEvents: 'none' } : {}),
              },
            ],
          },
        ],
      },
    ).scene;
  expect(hitTest(compile(false), { x: 50, y: 3 }, { context2d: createGeometryContext() })).toBe('edge');
  expect(hitTest(compile(true), { x: 50, y: 3 }, { context2d: createGeometryContext() })).toBeNull();
});

it('闭合边箭头可命中，闭合前的顶点不产生幽灵箭头', () => {
  const scene: Scene = {
    resources: { paints: [], clips: [] },
    animations: [],
    layout: { x: 0, y: 0, width: 80, height: 80 },
    primitives: [
      {
        type: 'path',
        id: 'host',
        commands: [
          { kind: 'move', to: [20, 20] },
          { kind: 'line', to: [40, 20] },
          { kind: 'line', to: [20, 40] },
          { kind: 'close' },
        ],
        arrowEnd: {
          shape: 'test',
          baseSize: 10,
          refX: 0,
          markerWidth: 10,
          markerHeight: 10,
          marker: [{ type: 'rect', x: 0, y: 0, width: 10, height: 10, fill: 'red' }],
        },
      },
    ],
  };
  const options = { context2d: createGeometryContext() };
  expect(hitTest(scene, { x: 20, y: 15 }, options)).toBe('host');
  expect(hitTest(scene, { x: 16, y: 44 }, options)).toBeNull();
});

it('将路径的填充规则和描边几何交给原生点测', () => {
  const context = createGeometryContext();
  const fill = vi.spyOn(context, 'isPointInPath').mockReturnValue(false);
  const dash = vi.spyOn(context, 'setLineDash');
  const stroke = vi.spyOn(context, 'isPointInStroke').mockImplementation(() => {
    expect(context.lineCap).toBe('round');
    expect(context.lineJoin).toBe('bevel');
    expect(context.lineDashOffset).toBe(3);
    return true;
  });
  const scene: Scene = {
    resources: { paints: [], clips: [] },
    animations: [],
    layout: { x: 0, y: 0, width: 20, height: 20 },
    primitives: [
      {
        id: 'outline',
        type: 'path',
        commands: [
          { kind: 'move', to: [0, 0] },
          { kind: 'line', to: [10, 0] },
        ],
        fill: 'red',
        fillRule: 'evenodd',
        stroke: 'black',
        strokeWidth: 4,
        lineCap: 'round',
        lineJoin: 'bevel',
        dashPattern: [4, 2],
        dashOffset: 3,
      },
    ],
  };
  expect(hitTest(scene, { x: 3, y: 2 }, { context2d: context })).toBe('outline');
  expect(fill).toHaveBeenCalledWith(3, 2, 'evenodd');
  expect(dash).toHaveBeenCalledWith([4, 2]);
  expect(stroke).toHaveBeenCalledOnce();
});
