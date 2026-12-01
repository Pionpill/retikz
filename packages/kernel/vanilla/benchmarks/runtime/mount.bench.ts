import { SceneRuntime } from '@retikz/vanilla';

import { defineBenchmark } from '../../../../../scripts/benchmarks/scenario';
import { sceneCases } from '../../../_benchmarks/scenes';

// 平铺整图已在 scene/mount-incremental 注册；这里只保留含 Scope 的专项
for (const spec of sceneCases.filter(scene => scene.scopes > 0)) {
  const { label, size } = spec;
  defineBenchmark(
    {
      sampleLimit: spec.sampleLimit,
      id: 'mount/' + label + '/' + size,
      dimensions: ['增量编译（无宿主初始帧）', label, size],
    },
    () => {
      const workload = spec.create();
      let runtime: SceneRuntime;
      return {
        run: () => {
          runtime = new SceneRuntime(workload.ir, { reconciler: { mode: 'incremental' } });
          return runtime.current.compilation.result;
        },
        afterEach: () => runtime.dispose(),
        verify: workload.verify,
      };
    },
    false,
    600000,
  );
}
