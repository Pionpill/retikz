import type { Scene, ScenePrimitive } from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import { readPropertyPath } from '@retikz/foundation';

import { prepareRuntimeSceneContent } from '../../_shared';
import type { SceneRuntimeSnapshot } from '../scene-frame';

export const prepareCanvasScene = (snapshot: SceneRuntimeSnapshot): Scene => prepareRuntimeSceneContent(snapshot.scene);

/** 按 snapshot primitive path 读取 exact occurrence */
export const primitiveAtPath = (snapshot: SceneRuntimeSnapshot, path: PropertyPath): ScenePrimitive | undefined =>
  readPropertyPath(snapshot.scene, path) as ScenePrimitive | undefined;
