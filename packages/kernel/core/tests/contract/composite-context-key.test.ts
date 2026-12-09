import { expect, it } from 'vitest';

import { createCompositeContextKey } from '../../src';

it('同名键身份独立，标签不能空白', () => {
  expect(createCompositeContextKey('id')).not.toBe(createCompositeContextKey('id'));
  for (const label of ['', '  '])
    expect(() => createCompositeContextKey(label)).toThrow(
      expect.objectContaining({ code: 'CORE_CONTRACT_VIOLATION' }),
    );
});
