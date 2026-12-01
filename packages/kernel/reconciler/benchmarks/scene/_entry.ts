import type { IRScene } from '@retikz/core';
import { SceneReconciler } from '@retikz/reconciler';

import type { SceneBenchmarkEntry } from '../../../_benchmarks/scene-lifecycle';
import { benchmarkCompileOptions } from '../../../_benchmarks/scene-options';

/** 从正式 IR 建立无输出目标的协调器 */
export const reconcilerEntry: SceneBenchmarkEntry<IRScene, SceneReconciler> = {
  id: 'reconciler-ir',
  prepare: ir => ir,
  mount: (ir, mode) => {
    const session = new SceneReconciler(benchmarkCompileOptions, { mode });
    session.mount(ir);
    return session;
  },
  read: session => session.read(),
  replace: (session, ir) => session.replace(ir),
};
