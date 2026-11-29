import type { Scene } from '@retikz/core';
import { resolveSceneTopology } from '@retikz/reconciler';
import type { CompileSceneProvenance } from '@retikz/reconciler';

import type { SceneRuntimeSnapshot } from './types';

/** 按引用将已编译的 Scene 与本次提交的拓扑组装为快照 */
export const createFullSceneRuntimeSnapshot = (
  scene: Scene,
  revision: number,
  provenance: CompileSceneProvenance,
): SceneRuntimeSnapshot => Object.freeze({ revision, scene, ...resolveSceneTopology(provenance, revision) });
