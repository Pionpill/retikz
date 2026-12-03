import { expect, it } from 'vitest';

import { DataScalarReducerOperationSchema, ReducerOperationSchema } from '../../../src';
import { checkDataSuite } from '../../check-suite';
import { metricsCases } from '../../reducer-operation/cases/metrics.eval';
import { suite } from '../suite';

checkDataSuite('scalar-reducer', suite);
it.each(['extent', 'quantile-band'])('通用聚合允许 %s，但紧凑聚合不可返回多列', kind => {
  const operation = metricsCases.find(item => item.expected.kind === kind)?.expected;
  expect(ReducerOperationSchema.safeParse(operation).success).toBe(true);
  expect(DataScalarReducerOperationSchema.safeParse(operation).success).toBe(false);
});
