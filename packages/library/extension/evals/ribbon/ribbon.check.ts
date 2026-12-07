import { expect, it } from 'vitest';
import { toJSONSchema } from 'zod';

import { RibbonDirectionSchema } from '../../src';
import { ribbon as suite } from '../suites';
import { centerline } from './construction.eval';

it('accepts an equivalent linear width curve, but not one with a different middle width', () => {
  const item = suite.cases.find(entry => entry.id === 'ribbon-taper')!;
  for (const [middle, success] of [
    [5, true],
    [6, false],
  ] as const) {
    const input = centerline({
      width: {
        kind: 'stops',
        stops: [
          { offset: 1, value: 2 },
          { offset: 0.5, value: middle },
          { offset: 0, value: 8 },
        ],
      },
    });
    expect(suite.grade(item, JSON.stringify(input))).toMatchObject({ schemaValid: true, success });
  }
});

it('keeps the runtime-only named-origin restriction visible in the offline audit', () => {
  const item = suite.cases.find(c => c.id === 'ribbon-nested-direction')!;
  const width = { kind: 'fixed', value: 8 };
  // Zod exports the Core polar origin string branch; the recursive refinement
  // forbidding named origins in a ribbon direction has no JSON Schema keyword.
  const contract = toJSONSchema(RibbonDirectionSchema, { io: 'input', reused: 'ref' });
  expect(JSON.stringify(contract)).toContain('"origin"');
  for (const origin of ['port', { origin: 'port', angle: 0, radius: 4 }]) {
    const direction = { origin, angle: 90, radius: 5 };
    const result = RibbonDirectionSchema.safeParse(direction);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.some(issue => issue.message.includes('named origin'))).toBe(true);
    expect(suite.grade(item, JSON.stringify(centerline({ width, end: { direction } }))).schemaValid).toBe(false);
  }
});
