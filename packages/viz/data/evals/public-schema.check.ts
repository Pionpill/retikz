import { expect, it } from 'vitest';
import { toJSONSchema, ZodType } from 'zod';
import type { $ZodType } from 'zod/v4/core';

import * as data from '../src';
import { suite as reference } from './data-reference/suite';
import { suite as reducer } from './reducer-operation/suite';
import { suite as regression } from './regression-method/suite';
import { suite as scalarReducer } from './scalar-reducer/suite';
import { suite as scale } from './scale-operation/suite';
import { suite as selector } from './selector-operation/suite';
import { suite as declaration } from './transform-declaration/suite';
import { suite as transform } from './transform/suite';

it('包根导出的每个 Zod 契约均来自实际评测入口或其输入子图', () => {
  const visited = new Set<$ZodType>();
  for (const { schema } of [reference, reducer, scalarReducer, regression, selector, scale, declaration, transform]) {
    toJSONSchema(schema, {
      io: 'input',
      override: ({ zodSchema }) => {
        // describe 会克隆契约；只沿共享同一结构定义的元数据克隆追溯，不将收窄的变体视为原契约
        let current: $ZodType | undefined = zodSchema;
        while (current && !visited.has(current)) {
          visited.add(current);
          const parent: $ZodType | undefined = current._zod.parent;
          current = parent?._zod.def === current._zod.def ? parent : undefined;
        }
      },
    });
  }
  const missing = Object.entries(data)
    .filter(([, value]) => value instanceof ZodType && !visited.has(value))
    .map(([name]) => name);
  expect(missing).toEqual([]);
});

// Transform 的注册工厂会重新生成外壳，不能仅凭包根的对象引用判定覆盖
for (const [kind, definition] of data.resolveTransformRegistry()) {
  it('内置变换注册契约与完整操作题库一致：' + kind, () => {
    const matching = transform.cases.filter(item => item.expected.kind === kind);
    expect(matching.length).toBeGreaterThan(0);
    for (const item of matching)
      expect(definition.schema.parse(item.expected)).toEqual(data.TransformSchema.parse(item.expected));
  });
}

it('内置统计与选行定义各有精确契约认可的答案', () => {
  for (const [kind, definition] of data.resolveStatisticsReducerRegistry()) {
    expect(
      reducer.cases.some(item => item.expected.kind === kind && definition.schema.safeParse(item.expected).success),
      kind,
    ).toBe(true);
  }
  for (const [kind, definition] of data.resolveRowSelectorRegistry()) {
    expect(
      selector.cases.some(item => item.expected.kind === kind && definition.schema.safeParse(item.expected).success),
      kind,
    ).toBe(true);
  }
});
