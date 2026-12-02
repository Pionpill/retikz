import type { IRDataTransform } from '../../../src';
import type { DataEvalCase } from '../../create-suite';
import { metricsCases } from '../../reducer-operation/cases/metrics.eval';
import { rowsCases } from '../../selector-operation/cases/rows.eval';

/** 在完整变换中组合分组与算子，使每个算子分支都保留原来的字段和值断言 */
export const groupOperationCases: Array<DataEvalCase<IRDataTransform>> = [
  ...metricsCases.map(({ id, task, expected }) => ({
    id: 'summary-' + id,
    task: '所有记录汇总成一行。' + task,
    expected: { kind: 'summarize', params: { metrics: [expected] } },
  })),
  ...rowsCases.map(({ id, task, expected }) => ({
    id: 'selection-' + id,
    task: '每个 team 只保留以下规则选出的原始记录。' + task,
    expected: { kind: 'select', params: { groupBy: ['team'], selector: expected } },
  })),
];
