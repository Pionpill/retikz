import { OverlayLayoutSchema } from '../../src';
import { createLayoutSuite } from '../create-suite';
import { alignmentCases } from './cases/alignment.eval';
import { cases } from './cases/authoring.eval';

export const suite = createLayoutSuite(OverlayLayoutSchema, [...cases, ...alignmentCases]);
