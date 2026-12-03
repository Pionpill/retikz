import { union } from 'zod';

import { BUILTIN_REGRESSIONS } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { cases } from './cases/method.eval';

/** 仅组合现有定义，各分支保留真实的输入、默认与参数校验 */
export const suite = createDataEvalSuite(union(BUILTIN_REGRESSIONS.map(definition => definition.schema)), cases);
