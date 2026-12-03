import type { IRDataScalarReducerOperation } from '../../../src';
import type { DataEvalCase } from '../../create-suite';
import { metricsCases } from '../../reducer-operation/cases/metrics.eval';

/** 只复用确定为单输出的场景，不按被测 schema 的解析结果筛选答案 */
export const cases: Array<DataEvalCase<IRDataScalarReducerOperation>> = metricsCases
  .filter(item => !['extent', 'quantile-band'].includes(item.expected.kind))
  .map(item => ({
    ...item,
    id: 'scalar-' + item.id,
    contrastId: item.contrastId && 'scalar-' + item.contrastId,
    task: '为紧凑编码配置单标量聚合。' + item.task,
  }));
