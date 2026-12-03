import { expect, it } from 'vitest';

import { BUILTIN_SCALES } from '../../../src';
import { checkDataSuite } from '../../check-suite';
import { suites } from '../suite';

it('每个内置映射都有精确参数题库', () =>
  expect(suites.map(entry => entry.type).sort()).toEqual(BUILTIN_SCALES.map(entry => entry.type).sort()));
for (const { type, suite } of suites) checkDataSuite('scale-' + type, suite);
