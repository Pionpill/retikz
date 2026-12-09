import { expect, expectTypeOf, it } from 'vitest';

import { createCompositeContextKey } from '../../src';
import type { CompositeCompileContext, CompositeContextKey } from '../../src';

it('同名键身份独立，标签不能空白', () => {
  expect(createCompositeContextKey('id')).not.toBe(createCompositeContextKey('id'));
  for (const label of ['', '  '])
    expect(() => createCompositeContextKey(label)).toThrow(
      expect.objectContaining({ code: 'CORE_CONTRACT_VIOLATION' }),
    );
});

it('键限定提供值和读取值的类型', () => {
  const key = createCompositeContextKey<number>('number');
  expectTypeOf(key).toEqualTypeOf<CompositeContextKey<number>>();
  const read = (ctx: CompositeCompileContext) => ctx.readContext(key);
  const provideNumber = (ctx: CompositeCompileContext) => ctx.provideContext<number>;
  expectTypeOf<ReturnType<typeof provideNumber>>().parameter(2).toEqualTypeOf<number>();
  expectTypeOf(read).returns.toEqualTypeOf<number | undefined>();
  expectTypeOf<CompositeContextKey<string>>().not.toExtend<CompositeContextKey<number>>();
});
