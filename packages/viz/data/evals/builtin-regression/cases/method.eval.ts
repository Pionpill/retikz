import type { IRRegressionMethod } from '../../../src';
import type { DataEvalCase } from '../../create-suite';
import { methodCases } from '../../regression-method/cases/method.eval';

/** 方法选择复用开放入口的内置场景；精确参数题只面向内置定义契约 */
export const cases: Array<DataEvalCase<IRRegressionMethod>> = [
  ...methodCases
    .filter(item =>
      ['auto', 'linear', 'quadratic', 'polynomial', 'logarithmic', 'exponential', 'power'].includes(item.expected.kind),
    )
    .map(item => ({ ...item, id: 'builtin-' + item.id })),
  { id: 'B001', task: '用四阶多项式拟合。', expected: { kind: 'polynomial', order: 4 } },
  {
    id: 'B002',
    task: '自动择优，依次尝试线性、四阶多项式。无参数候选用字符串简写，需要配置的候选写为完整方法。',
    expected: { kind: 'auto', candidates: ['linear', { kind: 'polynomial', order: 4 }] },
  },
  {
    id: 'B003',
    task: '自动择优，唯一候选是已注册的 robust-fit。用完整声明，按注册约定传入 loss 为 huber、cutoff 为 2、strict 为 false、missing 为 null、bins 为 [1,3]、weights 为含 a:1 的对象。',
    expected: {
      kind: 'auto',
      candidates: [
        { kind: 'robust-fit', loss: 'huber', cutoff: 2, strict: false, missing: null, bins: [1, 3], weights: { a: 1 } },
      ],
    },
  },
];
