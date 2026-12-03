import { expect, it } from 'vitest';

import { DataReferenceSchema } from '../../../src';
import { checkDataSuite } from '../../check-suite';
import { suite } from '../suite';

checkDataSuite('data-reference', suite, {
  reason: '连续和时间分支的类别顺序字段不可赋值；该禁用规则由独立反例验证，不计为正向覆盖。',
  path: '$.model[*].order',
  description: 'Category order is not supported for continuous or temporal fields',
});

it.each(['temporal', 'continuous'])('%s 字段不能附加类别顺序', type => {
  expect(
    DataReferenceSchema.safeParse({ reference: 'orders', model: [{ name: 'stamp', type, order: 'ascending' }] })
      .success,
  ).toBe(false);
});
