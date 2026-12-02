import { DataTransformDeclarationSchema } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { executionCases } from './cases/execution.eval';

/** 将题库绑定到完整作者输入契约 */
export const suite = createDataEvalSuite(DataTransformDeclarationSchema, executionCases);
