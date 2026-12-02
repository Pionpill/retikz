import { expect, it } from 'vitest';

import { DataModelSchema, ReducerOperationSchema, SelectorOperationSchema, TransformSchema } from '../src';

/** JSON Schema 无法完整投影的跨字段约束由原始 Zod 判定，不用模型猜隐藏实现 */
it('字段声明不能重复命名', () => {
  expect(DataModelSchema.safeParse([{ name: 'amount' }, { name: 'amount' }]).success).toBe(false);
});

const count = { kind: 'count', as: 'total' };
const summary = { kind: 'summarize', params: { metrics: [count] } };
const endpoint = { selector: { kind: 'first' }, fields: { id: 'store' } };
const density = { field: 'amount', xAs: 'x', densityAs: 'y' };
const smooth = { x: 'day', y: 'amount', xAs: 'x', yAs: 'y' };
it.each([
  ['分组键被指标覆盖', { kind: 'summarize', params: { metrics: [count], groupBy: ['total'] } }],
  ['指标重名', { ...summary, params: { metrics: [count, count] } }],
  ['既不计算也不选择的注解', { kind: 'annotate', params: {} }],
  [
    '注解与统计共用输出列',
    { kind: 'annotate', params: { metrics: [count], selectors: [{ selector: { kind: 'first' }, as: 'total' }] } },
  ],
  [
    '回填不能取多个并列行',
    { kind: 'annotate', params: { selectors: [{ selector: { kind: 'max', by: 'v', tie: 'all' }, as: 'peak' }] } },
  ],
  [
    '回填排名不能选两行',
    { kind: 'annotate', params: { selectors: [{ selector: { kind: 'top', by: 'v', n: 2 }, as: 'peak' }] } },
  ],
  ['分组键覆盖默认桶边界', { kind: 'bin', params: { field: 'v', groupBy: ['binStart'] } }],
  ['分组键覆盖桶内统计', { kind: 'bin', params: { field: 'v', groupBy: ['total'], metrics: [count] } }],
  ['端点未投影任何字段', { kind: 'relate', params: { source: endpoint, target: { ...endpoint, fields: {} } } }],
  ...[
    { kind: 'density', params: density },
    { kind: 'smooth', params: smooth },
  ].flatMap<[string, object]>(({ kind, params }) => [
    [kind + ' 退化采样范围', { kind, params: { ...params, extent: [2, 2] } }],
    [kind + ' 两个输出同名', { kind, params: { ...params, xAs: 'y' } }],
    [kind + ' 覆盖分组键', { kind, params: { ...params, groupBy: ['x'] } }],
  ]),
  ['不能将内置排序作为自由参数扩展', { kind: 'sort', params: { custom: true } }],
])('%s', (_, operation) => expect(TransformSchema.safeParse(operation).success).toBe(false));

it('多输出统计必须生成不同的列，且分位带边界严格递增', () => {
  const band = { kind: 'quantile-band', field: 'v', lowerP: 0.25, upperP: 0.75, outputs: { lower: 'lo', upper: 'hi' } };
  for (const invalid of [
    { ...band, upperP: 0.25 },
    { ...band, outputs: { ...band.outputs, points: [{ p: 0.5, as: 'lo' }] } },
    { kind: 'extent', field: 'v', as: { min: 'same', max: 'same' } },
    { kind: 'quantile', as: 'q', extra: 1 },
  ])
    expect(ReducerOperationSchema.safeParse(invalid).success).toBe(false);
  expect(
    SelectorOperationSchema.safeParse({ kind: 'outside-quantile-band', field: 'v', lowerP: 0.8, upperP: 0.2 }).success,
  ).toBe(false);
  expect(SelectorOperationSchema.safeParse({ kind: 'top', extra: 1 }).success).toBe(false);
});
