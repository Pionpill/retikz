import { expect, it } from 'vitest';

import { CompoundClipSchema } from '../src';
import { compoundClip as suite } from './clips.eval';

it('checks a grandchild against the selected definition, not the open parameter bag', () => {
  const input = {
    kind: 'compound',
    params: {
      children: [{ kind: 'compound', params: { children: [{ kind: 'circle', params: { cx: 1, cy: 2, r: -4 } }] } }],
    },
  };
  expect(CompoundClipSchema.safeParse(input).success).toBe(true);
  expect(suite.grade(suite.cases[0], JSON.stringify(input))).toMatchObject({ schemaValid: false, success: false });
});
