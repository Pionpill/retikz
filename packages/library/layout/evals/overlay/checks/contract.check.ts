import { checkLayoutSuite } from '../../check-suite';
import { suite } from '../suite';

checkLayoutSuite(suite);
import { expect, it } from 'vitest';

import { OverlayLayoutItemSchema } from '../../../src';

it('对齐与定点分支分别覆盖自身允许的垂直对齐；不能用另一分支代替', () => {
  for (const variant of OverlayLayoutItemSchema.options) {
    const missing = new Set<string>(variant.shape.alignSelf.unwrap().options);
    for (const item of suite.cases) {
      const source = item.expected;
      for (const [index, child] of (source.children ?? []).entries()) {
        if (!child.alignSelf || !missing.has(child.alignSelf) || !variant.safeParse(child).success) continue;
        const other = child.alignSelf === 'center' ? 'start' : 'center';
        const children = source.children!.map((value, i) => (i === index ? { ...value, alignSelf: other } : value));
        const wrong = suite.grade(item, JSON.stringify({ ...source, children }));
        expect(wrong.schemaValid).toBe(true);
        expect(wrong.checks).toContainEqual(
          expect.objectContaining({ path: `$.children[${index}].alignSelf`, kind: 'value', passed: false }),
        );
        missing.delete(child.alignSelf);
      }
    }
    expect([...missing]).toEqual([]);
  }
});
