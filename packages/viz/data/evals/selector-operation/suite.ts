import { SelectorOperationSchema } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { rowsCases } from './cases/rows.eval';

/** 将题库绑定到完整作者输入契约 */
export const suite = createDataEvalSuite(SelectorOperationSchema, rowsCases);
