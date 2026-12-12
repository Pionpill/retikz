import { SceneRuntime } from '@retikz/vanilla';
import { expect, it, vi } from 'vitest';

import type { BenchmarkExecution } from '../../../../../scripts/benchmarks/scenario';
import type { BenchmarkIdentity } from '../../../../../scripts/benchmarks/types';
import '../../benchmarks/element-batch.bench';

// 只执行百级真实更新的功能校验，不启动采样。计时区间必须走增量提交而非等价的全量替换。
const { updates } = vi.hoisted(() => ({
  updates: new Map<string, () => BenchmarkExecution<SceneRuntime['current']>>(),
}));
vi.mock('../../../../../scripts/benchmarks/scenario', () => ({
  defineBenchmark: ({ id }: BenchmarkIdentity, setup: () => BenchmarkExecution<SceneRuntime['current']>) => {
    if (id.startsWith('element-batch/update/100/')) updates.set(id.split('/').at(-1)!, setup);
  },
}));

it.each([
  ['equal', []],
  ['recolor', ['update']],
  ['many', Array<string>(10).fill('update')],
  ['insert', ['insert']],
  ['remove', ['remove']],
  ['reorder', ['remove', 'insert']],
  ['first-to-last', ['remove', 'insert']],
  ['last-to-first', ['remove', 'insert']],
  ['nested', ['update']],
] as const)('%s：连续两轮提交真实编辑，结果与完整编译一致', (edit, kinds) => {
  const execution = updates.get(edit)!();
  const update = vi.spyOn(SceneRuntime.prototype, 'update');
  const replace = vi.spyOn(SceneRuntime.prototype, 'replace');
  try {
    for (let i = 0; i < 2; i++) {
      execution.beforeEach?.();
      update.mockClear();
      replace.mockClear();
      const frame = execution.run();
      expect(replace).not.toHaveBeenCalled();
      expect(update).toHaveBeenCalledTimes(kinds.length ? 1 : 0);
      if (kinds.length) expect(update.mock.calls[0][0].patched.map(patch => patch.kind)).toEqual(kinds);
      execution.afterEach?.();
      execution.verify(frame);
    }
  } finally {
    update.mockRestore();
    replace.mockRestore();
    execution.dispose?.();
  }
});
