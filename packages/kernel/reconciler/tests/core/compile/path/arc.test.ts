import { alignAngleSweep, buildContourCommands, solveContourFillets, verticesToSegments } from '@retikz/math';
import { describe, expect, it } from 'vitest';

import type { IRStep } from '../../../../../core/src/schemas';
import { arc, line, move } from '../../../helpers/path-command-factory';
import { pathCommands } from './helpers';

describe("编译路径：'arc'", () => {
  it('arc 0°→90° 在 [0,0] 圆心 r=10 → M 10,0 A 10 10 0 0 1 0 10', () => {
    expect(
      pathCommands([
        { type: 'step', kind: 'move', to: [0, 0] },
        { type: 'step', kind: 'arc', startAngle: 0, endAngle: 90, radius: 10 },
      ]),
    ).toEqual([move([10, 0]), arc([0, 0], 10, 0, 90)]);
  });

  it('圆弧 0°→270°（大圆弧）→ largeArc 标志=1', () => {
    // 结构化期望：move 到 startPt (10,0)，再 arc 段角度跨 270° → adapter 自行计算 largeArc=1
    expect(
      pathCommands([
        { type: 'step', kind: 'move', to: [0, 0] },
        { type: 'step', kind: 'arc', startAngle: 0, endAngle: 270, radius: 10 },
      ]),
    ).toEqual([move([10, 0]), arc([0, 0], 10, 0, 270)]);
  });

  it('arc 之后接 line：line 起点是弧的终点（不是圆心）', () => {
    // 弧终点 = (0, 10)；line 从 (0, 10) → (50, 50)
    expect(
      pathCommands([
        { type: 'step', kind: 'move', to: [0, 0] },
        { type: 'step', kind: 'arc', startAngle: 0, endAngle: 90, radius: 10 },
        { type: 'step', kind: 'line', to: [50, 50] },
      ]),
    ).toEqual([move([10, 0]), arc([0, 0], 10, 0, 90), line([50, 50])]);
  });

  it('arc 圆心带偏移（move 到 [5,5]）', () => {
    // 起点 = (5+10, 5) = (15, 5)；圆心 = (5,5)，r=10
    expect(
      pathCommands([
        { type: 'step', kind: 'move', to: [5, 5] },
        { type: 'step', kind: 'arc', startAngle: 0, endAngle: 90, radius: 10 },
      ]),
    ).toEqual([move([15, 5]), arc([5, 5], 10, 0, 90)]);
  });

  it('line 与 arc 在浮点容差内连续拼接闭合时保持单一子路径，不插入多余 move', () => {
    const segments = verticesToSegments([
      [0, -78],
      [102, -22],
      [66, 72],
      [-66, 72],
      [-102, -22],
    ]);
    const fillets = solveContourFillets(segments, 18) ?? [];
    const steps: Array<IRStep> = buildContourCommands(segments, fillets).map(command => {
      if (command.kind === 'move') return { type: 'step', kind: 'move', to: command.to };
      if (command.kind === 'line') return { type: 'step', kind: 'line', to: command.to };
      if (command.kind === 'close') return { type: 'step', kind: 'cycle' };
      const aligned = alignAngleSweep(command.startAngle, command.endAngle, command.counterClockwise ?? false);
      return {
        type: 'step',
        kind: 'arc',
        center: command.center,
        radius: command.radius,
        startAngle: aligned.start,
        endAngle: aligned.end,
      };
    });

    const commands = pathCommands(steps);

    expect(commands.filter(command => command.kind === 'move')).toHaveLength(1);
    expect(commands[0]?.kind).toBe('move');
    expect(commands.at(-1)).toEqual({ kind: 'close' });
  });

  it('arc 起点与上一段终点偏差超出容差时仍插入新 move 开启子路径', () => {
    const commands = pathCommands([
      { type: 'step', kind: 'move', to: [0, 0] },
      { type: 'step', kind: 'line', to: [9, 0] },
      { type: 'step', kind: 'arc', center: [0, 0], startAngle: 0, endAngle: 90, radius: 10 },
    ]);

    expect(commands.filter(command => command.kind === 'move')).toHaveLength(2);
  });
});
