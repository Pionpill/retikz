import { embed, normalizeScene, scene } from '@retikz/vanilla';
import { it, expect } from 'vitest';

import { array, matrix, map, chain, stack, queue } from '../src/collection';

it('集合输入保留不同实例的真实槽位，跳过文本简写', () => {
  const left = { prepared: 'left' };
  const right = { prepared: 'right' };
  const cell = (input: object) => ({
    content: embed({
      props: input,
      adapter: {
        kind: 'test.input',
        lower: () => ({
          node: { namespace: 'fixture', type: 'leaf' },
          providerDependencies: { roots: [], providers: [] },
          runtimeInputs: [{ path: [], input }],
        }),
      },
    }),
  });
  const a = cell(left),
    b = cell(right);
  const result = normalizeScene(
    scene([
      array({ items: ['text', a] }),
      stack({ items: [b] }),
      queue({ items: [a] }),
      map({ entries: [{ key: a, value: b }] }),
      matrix({
        items: [
          ['text', a],
          [b, 'text'],
        ],
      }),
      chain({
        items: [
          { kind: 'parallel', branches: [{ items: [{ kind: 'cell', ...a }] }, { items: [{ kind: 'cell', ...b }] }] },
        ],
      }),
    ]),
  );
  const expected = [
    [0, 'items', 1],
    [1, 'items', 0],
    [2, 'items', 0],
    [3, 'entries', 0, 'key'],
    [3, 'entries', 0, 'value'],
    [4, 'items', 0, 1],
    [4, 'items', 1, 0],
    [5, 'items', 0, 'branches', 0, 'items', 0],
    [5, 'items', 0, 'branches', 1, 'items', 0],
  ];
  expect(result.runtimeInputs?.map(binding => binding.path)).toEqual(
    expected.map(path => ['children', ...path, 'content']),
  );
  [left, right, left, left, right, left, right, left, right].forEach((input, index) =>
    expect(result.runtimeInputs?.[index].input).toBe(input),
  );
  expect(JSON.stringify(result.ir)).not.toContain('prepared');
});
