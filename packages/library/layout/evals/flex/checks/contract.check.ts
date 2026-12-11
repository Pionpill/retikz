import { checkLayoutSuite } from '../../check-suite';
import { suite } from '../suite';

checkLayoutSuite(suite);
import { expect, it } from 'vitest';

it('统一间距允许展开成两个相同的物理间距，但不能只改一轴', () => {
  const item = suite.cases.find(c => c.id === 'F06')!;
  for (const column of [5, 6]) {
    const score = suite.grade(item, JSON.stringify({ ...item.expected, gap: { row: 5, column } }));
    expect(score.schemaValid).toBe(true);
    expect(score.success).toBe(column === 5);
  }
});
