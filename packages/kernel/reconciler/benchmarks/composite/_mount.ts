import { defineBenchmark } from '../../../../../scripts/benchmarks/scenario';
import { createReconcilerBenchmark } from '../reconcile/_execution';
import { compositeCompileOptions, createCompositeWorkload } from './_cell';
import { generatedOptions, keyedOptions, createGeneratedMount } from './_generated';
import { compositeScales } from './_scales';

/** 注册指定会话模式的四种 Composite 首屏场景 */
export const defineCompositeMount = (phase: 'full' | 'mount') => {
  for (const { count, shortLatencySampling } of compositeScales) {
    for (const kind of ['direct', 'replay', 'collection', 'collection-keyed', 'layout'] as const) {
      const cell = kind === 'direct' || kind === 'replay';
      const generated = kind === 'layout' ? 'layout' : 'collection';
      const options = cell
        ? compositeCompileOptions
        : kind === 'collection-keyed'
          ? keyedOptions('keyed')
          : generatedOptions;
      const scale = cell ? `${count} 个作者实例` : `1 个实例生成 ${count} 项`;
      defineBenchmark(
        {
          id: `reconciler/${phase}/composite/${kind}/${count}`,
          dimensions: [phase === 'full' ? '非增量全量' : '增量首屏', 'composite', kind, scale, '首次编译'],
          shortLatencySampling,
        },
        () =>
          createReconcilerBenchmark(
            cell ? createCompositeWorkload(count, kind === 'replay') : createGeneratedMount(count, generated),
            phase === 'mount',
            options,
          ),
        false,
        600_000,
      );
    }
  }
};
