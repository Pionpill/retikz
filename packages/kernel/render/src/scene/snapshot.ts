import type { Scene } from '@retikz/core';
import { resolveSceneTopology } from '@retikz/reconciler';
import type { CompileSceneProvenance } from '@retikz/reconciler';

import type { RuntimeScene, SceneRuntimeSnapshot } from './types';

/**
 * 递归冻结 Computation 新创建且尚未对外暴露的 plain output
 * @template T 递归冻结且原样返回的计算输出类型
 */
const freezeComputationOutput = <T>(value: T): T => {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    value.forEach(item => freezeComputationOutput(item));
  } else {
    Object.values(value).forEach(item => freezeComputationOutput(item));
  }

  return Object.isFrozen(value) ? value : Object.freeze(value);
};

/** 把 full compile Scene 规范化为 Runtime snapshot */
export const createFullSceneRuntimeSnapshot = (
  scene: Scene,
  revision: number,
  provenance: CompileSceneProvenance,
): SceneRuntimeSnapshot => {
  const runtimeScene = freezeComputationOutput({
    ...scene,
    primitives: scene.primitives,
    resources: scene.resources ?? { paints: [], clips: [] },
    animations: scene.animations ?? [],
  }) as RuntimeScene;
  return Object.freeze({
    revision,
    scene: runtimeScene,
    ...resolveSceneTopology(provenance, revision),
  });
};
