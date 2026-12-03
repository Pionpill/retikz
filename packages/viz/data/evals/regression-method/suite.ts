import { RegressionMethodSchema } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { methodCases } from './cases/method.eval';

/** 将题库绑定到完整作者输入契约 */
export const suite = createDataEvalSuite(RegressionMethodSchema, methodCases);
