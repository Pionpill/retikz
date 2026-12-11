import { expect, it } from 'vitest';
import type { ZodType } from 'zod';

import type { createLayoutSuite } from './create-suite';

export function checkLayoutSuite<S extends ZodType>(suite: ReturnType<typeof createLayoutSuite<S>>) {
  it('题号不重复', () => expect(new Set(suite.cases.map(item => item.id)).size).toBe(suite.cases.length));
  for (const item of suite.cases)
    it(item.id, () => {
      const right = suite.grade(item, JSON.stringify(item.expected));
      expect(right.success, right.diagnostics.join('\n')).toBe(true);
      const wrong = suite.grade(item, JSON.stringify(Object.assign({}, item.expected, item.wrong)));
      expect(wrong.schemaValid, wrong.diagnostics.join('\n')).toBe(true);
      expect(wrong.success).toBe(false);
      expect(JSON.parse(suite.prompt(item)!.user)).toEqual({ schema: suite.contract, task: item.task });
    });
}
