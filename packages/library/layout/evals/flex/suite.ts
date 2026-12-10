import { isJsonObject } from '../../../../../scripts/evals';
import { FlexLayoutSchema } from '../../src';
import { createLayoutSuite } from '../create-suite';
import { cases } from './cases/authoring.eval';
import { distributionCases } from './cases/distribution.eval';

export const suite = createLayoutSuite(FlexLayoutSchema, [...cases, ...distributionCases], value => {
  if (!isJsonObject(value) || !isJsonObject(value.gap) || value.gap.row !== value.gap.column) return value;
  return { ...value, gap: value.gap.row };
});
