import { GridLayoutSchema } from '../../src';
import { createLayoutSuite } from '../create-suite';
import { cases } from './cases/authoring.eval';
import { distributionCases } from './cases/distribution.eval';

export const suite = createLayoutSuite(GridLayoutSchema, [...cases, ...distributionCases]);
