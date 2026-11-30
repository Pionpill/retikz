import type { BoundsRect } from '@retikz/math';
import { assert, describe, expect, it } from 'vitest';

import type { PathCommand } from '../../src';
import { calculatePathBounds } from '../../src';

const expectBoundsClose = (actual: ReturnType<typeof calculatePathBounds>, expected: BoundsRect): void => {
  assert(actual);
  expect(actual.x).toBeCloseTo(expected.x, 8);
  expect(actual.y).toBeCloseTo(expected.y, 8);
  expect(actual.width).toBeCloseTo(expected.width, 8);
  expect(actual.height).toBeCloseTo(expected.height, 8);
};

describe('calculatePathBounds', () => {
  it('使用真正的二次极值代替控制点', () => {
    expectBoundsClose(
      calculatePathBounds([
        { kind: 'move', to: [0, 0] },
        { kind: 'quad', control: [100, 100], to: [200, 0] },
      ]),
      { x: 0, y: 0, width: 200, height: 50 },
    );
  });

  it('求解两个轴上的三次导数根', () => {
    expectBoundsClose(
      calculatePathBounds([
        { kind: 'move', to: [0, 0] },
        { kind: 'cubic', control1: [0, 100], control2: [100, 100], to: [100, 0] },
      ]),
      { x: 0, y: 0, width: 100, height: 75 },
    );
  });

  it('将圆形边界限制为定向扫描', () => {
    expectBoundsClose(calculatePathBounds([{ kind: 'arc', center: [0, 0], radius: 10, startAngle: 0, endAngle: 90 }]), {
      x: 0,
      y: 0,
      width: 10,
      height: 10,
    });
  });

  it('包括用于完整扫描的旋转椭圆极值', () => {
    const halfExtent = Math.sqrt(58);
    expectBoundsClose(
      calculatePathBounds([
        {
          kind: 'ellipseArc',
          center: [20, 30],
          radiusX: 10,
          radiusY: 4,
          rotation: 45,
          startAngle: 0,
          endAngle: 360,
        },
      ]),
      { x: 20 - halfExtent, y: 30 - halfExtent, width: 2 * halfExtent, height: 2 * halfExtent },
    );
  });

  it.each([
    {
      label: 'explicit counter-clockwise long sweep',
      command: { kind: 'arc', center: [0, 0], radius: 10, startAngle: 0, endAngle: 90, counterClockwise: true },
    },
    {
      label: 'explicit clockwise long sweep',
      command: { kind: 'arc', center: [0, 0], radius: 10, startAngle: 90, endAngle: 0, counterClockwise: false },
    },
    {
      label: 'input beyond one revolution',
      command: { kind: 'arc', center: [0, 0], radius: 10, startAngle: 0, endAngle: 720 },
    },
  ] satisfies Array<{ label: string; command: PathCommand }>)('$label 遵循对齐扫描', ({ command }) => {
    expectBoundsClose(calculatePathBounds([command]), { x: -10, y: -10, width: 20, height: 20 });
  });

  it('保持零扫描作为有限点边界', () => {
    expectBoundsClose(calculatePathBounds([{ kind: 'arc', center: [0, 0], radius: 10, startAngle: 0, endAngle: 0 }]), {
      x: 10,
      y: 0,
      width: 0,
      height: 0,
    });
  });

  it('当光标与弧起点不同时，包括隐式连接器', () => {
    expectBoundsClose(
      calculatePathBounds([
        { kind: 'move', to: [0, 0] },
        { kind: 'arc', center: [20, 20], radius: 20, startAngle: 0, endAngle: 90 },
      ]),
      { x: 0, y: 0, width: 40, height: 40 },
    );
  });

  it('跟踪关闭和多个子路径光标', () => {
    expectBoundsClose(
      calculatePathBounds([
        { kind: 'move', to: [0, 0] },
        { kind: 'line', to: [10, 0] },
        { kind: 'close' },
        { kind: 'line', to: [0, 10] },
        { kind: 'move', to: [-5, -5] },
        { kind: 'line', to: [-2, -1] },
      ]),
      { x: -5, y: -5, width: 15, height: 15 },
    );
  });

  it('空路径与孤立 move 不贡献边界', () => {
    expect(calculatePathBounds([])).toBeUndefined();
    expect(calculatePathBounds([{ kind: 'move', to: [12, 34] }])).toBeUndefined();
    expect(calculatePathBounds([{ kind: 'move', to: [12, 34] }, { kind: 'close' }])).toBeUndefined();
  });
});
