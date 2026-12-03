import { TransformSchema } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { binAndSampleCases } from './cases/bin-and-sample.eval';
import { groupOperationCases } from './cases/group-operation.eval';
import { intervalAndShareCases } from './cases/interval-and-share.eval';
import { rowShapeCases } from './cases/row-shape.eval';

/** 将题库绑定到完整作者输入契约 */
export const suite = createDataEvalSuite(TransformSchema, [
  ...rowShapeCases,
  ...intervalAndShareCases,
  ...binAndSampleCases,
  ...groupOperationCases,
]);
