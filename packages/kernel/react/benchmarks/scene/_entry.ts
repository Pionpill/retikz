import { SceneRuntime } from '@retikz/vanilla';

import type { SceneBenchmarkEntry } from '../../../_benchmarks/scene-lifecycle';
import { benchmarkCompileOptions } from '../../../_benchmarks/scene-options';
import { convertReactToInputScene } from '../../src';
import { createSceneJsx } from '../_scene-inputs';

/** 以预建 JSX 为输入；转换和 Vanilla 编译在计时内，不包含 ReactDOM 或绘制 */
export const reactEntry: SceneBenchmarkEntry<ReturnType<typeof createSceneJsx>, SceneRuntime> = {
  id: 'react-jsx',
  prepare: createSceneJsx,
  mount: (jsx, mode) =>
    SceneRuntime.fromInput(convertReactToInputScene(jsx), {
      compile: benchmarkCompileOptions,
      reconciler: { mode },
    }),
  read: runtime => runtime.current,
  replace: (runtime, jsx) => runtime.replace(convertReactToInputScene(jsx)),
};
