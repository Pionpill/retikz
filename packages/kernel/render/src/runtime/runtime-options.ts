import type { IRAnimationTrack, ScenePrimitive } from '@retikz/core';
import { readPropertyPath } from '@retikz/foundation';
import type { PropertyPath, ValueOf } from '@retikz/foundation';

import type { SceneRuntimeSnapshot, SceneIdentity } from '../scene';
import { readOccurrenceAnimationIndex } from '../shared';
import { createSceneIdentityMap, runtimeStructuralEquals } from './shared';

/** 沿 canonical primitivePath 读取 occurrence 对应 primitive */
const primitiveAtPath = (snapshot: SceneRuntimeSnapshot, path: PropertyPath): ScenePrimitive | undefined =>
  readPropertyPath(snapshot.scene, path) as ScenePrimitive | undefined;

/** 读取该图元及其资源使用处的动画，不包含独立子图元 */
export const occurrenceAnimationTracks = (
  primitive: ScenePrimitive | undefined,
  snapshot: SceneRuntimeSnapshot,
): Array<IRAnimationTrack> =>
  primitive === undefined ? [] : (readOccurrenceAnimationIndex(snapshot.scene).get(primitive) ?? []);

/** Animated occurrence descriptor 变化类型 */
export const SceneAnimationOccurrenceChangeKind = {
  Added: 'added',
  Changed: 'changed',
  Unchanged: 'unchanged',
  Removed: 'removed',
} as const;

/** Animated occurrence descriptor 变化类型取值 */
export type SceneAnimationOccurrenceChangeKind = ValueOf<typeof SceneAnimationOccurrenceChangeKind>;

/** 单个 animated occurrence 在相邻 lineage 间的 descriptor 变化 */
type SceneAnimationOccurrenceChange = Readonly<{
  /** occurrence 的稳定 Runtime identity */
  identity: SceneIdentity;
  /** descriptor 相对变化 */
  kind: SceneAnimationOccurrenceChangeKind;
}>;

/** Scene root 与各 SceneIdentity 动画 descriptor 的结构化 diff */
export type SceneAnimationDescriptorDiff = Readonly<{
  /** Scene root animation descriptor 是否改变 */
  rootChanged: boolean;
  /** Animated occurrences 按当前顺序再追加新增项的变化集合 */
  occurrences: ReadonlyArray<SceneAnimationOccurrenceChange>;
}>;

/** 按 SceneIdentity 比较动画 descriptor */
export const diffSceneAnimationDescriptors = (
  current: SceneRuntimeSnapshot | undefined,
  next: SceneRuntimeSnapshot,
): SceneAnimationDescriptorDiff => {
  const currentEntries =
    current?.topology.flatMap(node => {
      const animations = occurrenceAnimationTracks(primitiveAtPath(current, node.primitivePath), current);
      return animations.length === 0 ? [] : ([[node.identity, animations]] as const);
    }) ?? [];
  const nextEntries = next.topology.flatMap(node => {
    const animations = occurrenceAnimationTracks(primitiveAtPath(next, node.primitivePath), next);
    return animations.length === 0 ? [] : ([[node.identity, animations]] as const);
  });
  const currentByIdentity = createSceneIdentityMap(currentEntries);
  const nextByIdentity = createSceneIdentityMap(nextEntries);
  const occurrences: Array<SceneAnimationOccurrenceChange> = [];

  for (const [identity, animations] of currentEntries) {
    const candidate = nextByIdentity.get(identity);
    occurrences.push(
      Object.freeze({
        identity,
        kind:
          candidate === undefined
            ? SceneAnimationOccurrenceChangeKind.Removed
            : runtimeStructuralEquals(animations, candidate)
              ? SceneAnimationOccurrenceChangeKind.Unchanged
              : SceneAnimationOccurrenceChangeKind.Changed,
      }),
    );
  }

  for (const [identity] of nextEntries) {
    if (currentByIdentity.has(identity)) continue;

    occurrences.push(
      Object.freeze({
        identity,
        kind: SceneAnimationOccurrenceChangeKind.Added,
      }),
    );
  }

  return Object.freeze({
    rootChanged: current === undefined || !runtimeStructuralEquals(current.scene.animations, next.scene.animations),
    occurrences: Object.freeze(occurrences),
  });
};
