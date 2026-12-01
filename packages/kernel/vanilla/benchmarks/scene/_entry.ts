import type { IRScene } from '@retikz/core';
import { SceneRuntime } from '@retikz/vanilla';
import type { InputScene } from '@retikz/vanilla';

import type { SceneBenchmarkEntry } from '../../../_benchmarks/scene-lifecycle';
import { benchmarkCompileOptions } from '../../../_benchmarks/scene-options';

/** IR 从已类型化场景开始，不把 normalize 计入这一行 */
export const vanillaIrEntry: SceneBenchmarkEntry<IRScene, SceneRuntime> = {
  id: 'vanilla-ir',
  prepare: ir => ir,
  mount: (ir, mode) => new SceneRuntime(ir, { compile: benchmarkCompileOptions, reconciler: { mode } }),
  read: runtime => runtime.current,
  replace: (runtime, ir) => runtime.replace(ir),
};

/** 作者输入不带 IR version；首屏和整份替换都包含真实归一化 */
export const vanillaInputEntry: SceneBenchmarkEntry<InputScene, SceneRuntime> = {
  id: 'vanilla-input',
  prepare: ir => ({ type: 'scene', children: ir.children }),
  mount: (input, mode) => SceneRuntime.fromInput(input, { compile: benchmarkCompileOptions, reconciler: { mode } }),
  read: runtime => runtime.current,
  replace: (runtime, input) => runtime.replace(input),
};
