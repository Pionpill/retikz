import { ReducerOperationSchema } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { metricsCases } from './cases/metrics.eval';

/** 将题库绑定到完整作者输入契约 */
export const suite = createDataEvalSuite(ReducerOperationSchema, metricsCases);
