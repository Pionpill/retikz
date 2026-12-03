import { ScaleOperationSchema } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { mappingCases } from './cases/mapping.eval';

/** 将题库绑定到完整作者输入契约 */
export const suite = createDataEvalSuite(ScaleOperationSchema, mappingCases);
