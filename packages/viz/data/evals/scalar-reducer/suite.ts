import { DataScalarReducerOperationSchema } from '../../src';
import { createDataEvalSuite } from '../create-suite';
import { cases } from './cases/aggregate.eval';

/** 紧凑字段聚合只接收单标量候选 */
export const suite = createDataEvalSuite(DataScalarReducerOperationSchema, cases);
