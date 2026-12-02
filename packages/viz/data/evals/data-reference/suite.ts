import { DataReferenceSchema } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { bindingCases } from './cases/binding.eval';

/** 将题库绑定到完整作者输入契约 */
export const suite = createDataEvalSuite(DataReferenceSchema, bindingCases);
