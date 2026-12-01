import {
  createGeneratedUpdate,
  keyedOptions,
  collectionMemoOptions,
  collectionMemoNodes,
} from '../composite/_generated';
import { defineCacheRow } from './_matrix';

for (const change of ['equal', 'paint', 'width'] as const)
  defineCacheRow(
    'Composite',
    '生成的带 key 子项',
    change,
    '局部 patch 后保留的子声明',
    n => ({
      workload: createGeneratedUpdate(n, 'collection', change),
      options: keyedOptions('patches'),
      observe(entries) {
        const entry = entries[1];
        if (entry.type !== 'composite') throw Error('Expected Composite');
        return {
          values: entry.current!.declarations!.pages.flat(),
          hits: change === 'equal' ? n : change === 'paint' ? n - 1 : Math.floor(n / 2),
        };
      },
    }),
    change === 'equal',
  );

for (const reuse of [false, true])
  defineCacheRow(
    'Composite',
    '生成的带 key 子项',
    reuse ? '单项换色（作者 memo 命中）' : '单项换色（不读取作者 memo）',
    '相同 keyed 输出，检查作者 slot',
    n => ({
      workload: createGeneratedUpdate(n, 'collection', 'paint'),
      options: collectionMemoOptions(reuse),
      observe(entries) {
        const entry = entries[1];
        if (entry.type !== 'composite') throw Error('Expected collection');
        return { values: collectionMemoNodes(entry.current!.memo!), hits: reuse ? n - 1 : 0 };
      },
    }),
  );
