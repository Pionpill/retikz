import type { IRScene } from '@retikz/core';
import type { CompileOptions } from '@retikz/reconciler';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../../scripts/benchmarks/scenario';
import { benchmarkCompileOptions } from '../../../_benchmarks/scene-options';
import { readWeaveCurrent, WeaveManager } from '../../src/weave';
import type { WeaveEntry } from '../../src/weave';
import { createReconcilerBenchmark } from '../reconcile/_execution';
import { compileBenchmarkSnapshot } from '../reconcile/_snapshot';
import { createUpdateBenchmark } from '../reconcile/_update';
import { createUpdateWorkload, updateChild } from '../reconcile/_update-workload';
import type { UpdateBenchmarkWorkload } from '../reconcile/_update-workload';

/** 仅改变一个根元素，其余作者输入在各档保持不变 */
export const replaceRoot = (scene: IRScene, index: number, next: IRScene['children'][number], equal = false) => {
  const children = scene.children.slice();
  children[index] = next;
  return createUpdateWorkload(
    [scene, { ...scene, children }],
    root => [[updateChild(root, index, next)], [updateChild(root, index, scene.children[index])]],
    1,
    equal ? 'equal' : 'real',
  );
};

/** 观察同一提交位置的产物引用，不把引用相同数当访问次数 */
type Slots = { values: ReadonlyArray<object | null | undefined>; hits: number };
export type CacheCase = {
  workload: UpdateBenchmarkWorkload;
  observe: (entries: ReadonlyArray<WeaveEntry>) => Slots;
  options?: CompileOptions;
};
const scales = [1, 10, 100, 1000] as const;

/** 每组只注册一次首屏；更新另外开未计时的 Weave 会话验证槽位 */
export const defineCacheRow = (
  domain: string,
  axis: string,
  operation: string,
  evidence: string,
  create: (n: number) => CacheCase,
  includeMount = false,
) => {
  for (const n of scales) {
    const prefix = 'cache/' + domain + '/' + axis + '/';
    if (includeMount)
      defineBenchmark(
        { id: prefix + 'mount/' + n, dimensions: ['增量首屏', domain, axis, String(n), '新会话'] },
        () => {
          const { workload, options = benchmarkCompileOptions } = create(n);
          const ir = workload.states[0];
          const expected = compileBenchmarkSnapshot(ir, options);
          return createReconcilerBenchmark(
            { ir, verify: result => expect(result).toEqual(expected.result) },
            true,
            options,
          );
        },
      );
    defineBenchmark(
      {
        id: prefix + operation + '/' + n,
        dimensions: ['增量更新', domain, axis, String(n), operation + '：' + evidence],
      },
      () => {
        const { workload, observe, options = benchmarkCompileOptions } = create(n);
        const probe = new WeaveManager(workload.states[0], options);
        probe.mount();
        const old = observe(readWeaveCurrent(probe.root).children).values;
        const [forward] = workload.batches(probe.root.scopeId, p => probe.getScopeId(p));
        const update = probe.prepareUpdate(forward);
        update.commit();
        update.finish();
        const { values, hits } = observe(readWeaveCurrent(probe.root).children);
        expect(values.length).toBeGreaterThan(0);
        expect(values.length).toBe(old.length);
        expect([...old, ...values].every(v => v != null)).toBe(true);
        const reused = values.filter((v, i) => v === old[i]).length;
        expect(reused).toBe(hits);
        const measured = createUpdateBenchmark(workload, 'auto', { compileOptions: options });
        return {
          ...measured,
          observations: { ...measured.observations, probeSlots: values.length, probeHits: reused },
        };
      },
      false,
      600000,
    );
  }
};
