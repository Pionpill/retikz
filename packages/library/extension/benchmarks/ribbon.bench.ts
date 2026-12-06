import type { IRPosition, PathCommand } from '@retikz/core';
import { ribbonPathDefinition } from '@retikz/extension';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../scripts/benchmarks/scenario';

const cases = [
  { kind: 'line', segments: 1, samples: 2 },
  { kind: 'quad', segments: 1, samples: 32 },
  { kind: 'quad', segments: 8, samples: 32 },
] as const;
const unexpected = (): never => {
  throw new Error('当前 Ribbon 场景不包含描边或标签');
};

for (const { kind, segments, samples } of cases) {
  defineBenchmark(
    {
      id: 'ribbon/' + kind + '/' + segments,
      dimensions: ['Ribbon', kind === 'line' ? '直线' : '二次曲线', segments + ' 段 / ' + samples + ' 采样点'],
    },
    () => {
      const origin: IRPosition = [0, 0];
      const commands: Array<PathCommand> = [{ kind: 'move', to: origin }];
      type Context = Parameters<typeof ribbonPathDefinition.compile>[0];
      const children: NonNullable<Context['path']['children']> = [{ type: 'step', kind: 'move', to: origin }];
      for (let i = 0; i < segments; i++) {
        const to: IRPosition = [(i + 1) * 16, 0];
        const control: IRPosition = [i * 16 + 8, i % 2 === 0 ? 6 : -6];
        if (kind === 'line') {
          commands.push({ kind: 'line', to });
          children.push({ type: 'step', kind: 'line', to });
        } else {
          commands.push({ kind: 'quad', control, to });
          children.push({ type: 'step', kind: 'curve', control, to });
        }
      }
      const parsed = ribbonPathDefinition.schema.parse({
        type: 'path',
        kind: 'ribbon',
        children,
        kindOptions: {
          width: { kind: 'fixed', value: 4 },
          sampling: { kind: 'fixed', samples },
        },
      });
      if (parsed.kindOptions.mode !== 'centerline') throw new Error('Expected centerline');
      const context: Context = {
        path: { type: 'path', kind: 'ribbon', kindOptions: parsed.kindOptions, children },
        appearance: { strokeEnabled: false },
        round: value => value,
        materializePath: () => commands,
        wrapOutput: output => output,
        emitStroke: unexpected,
        resolveHostLabel: unexpected,
        emitHostLabels: unexpected,
        emitBoundaryLabels: () => [],
      };
      const observations = { segments, samples, outlineCommands: 0 };
      return {
        observations,
        run: () => ribbonPathDefinition.compile(context),
        verify: result => {
          const path = result && Array.from(result.primitives)[0];
          expect(path?.type).toBe('path');
          if (path?.type === 'path') {
            observations.outlineCommands = path.commands.length;
            expect(path.commands.at(-1)).toEqual({ kind: 'close' });
            expect(path.commands.length).toBeGreaterThanOrEqual(2 * samples);
            expect(path.commands.some(cmd => cmd.kind === 'cubic')).toBe(kind === 'quad');
            expect(Array.from(result?.boundsPoints ?? []).every(point => point.every(Number.isFinite))).toBe(true);
          }
        },
      };
    },
  );
}
