import type { IRAnimationTrack, ScenePrimitive } from '@retikz/core';
import { visitSceneContent } from '@retikz/core';
import type { ValueOf } from '@retikz/foundation';
import type { SceneCommit } from '@retikz/reconciler';

import type { SceneRuntimeSnapshot, SceneIdentity } from '../scene';
import { readOccurrenceAnimationIndex } from '../shared';
import type { RenderSceneFrame } from './scene-frame';
import { usesPaintContent } from './scene-frame';
import { runtimeStructuralEquals } from './shared';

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

/** 局部消息中只有已修改或退役的图元需要核对轨道；整表资源替换可能改变任意使用处 */
export const resolveCommitAnimationDiff = (
  current: SceneRuntimeSnapshot | undefined,
  next: SceneRuntimeSnapshot,
  patch: Extract<SceneCommit, { kind: 'patch' }> | undefined,
  frame: Pick<ReturnType<RenderSceneFrame['prepare']>, 'visitChanges'>,
): SceneAnimationDescriptorDiff => {
  if (!current || !patch) return { rootChanged: true, occurrences: [] };
  if (!patch.patches.length) return { rootChanged: false, occurrences: [] };
  const changedPaints =
    patch.patches.some(item => item.kind === 'setResources') &&
    (current.scene.resources.paints.some(p => 'tile' in p) || next.scene.resources.paints.some(p => 'tile' in p));
  const occurrences: Array<SceneAnimationOccurrenceChange> = [];
  const tracks = (primitive: ScenePrimitive | undefined, snapshot: SceneRuntimeSnapshot) => {
    if (!primitive || !usesPaintContent(primitive)) return primitive?.animations;
    const result: Array<IRAnimationTrack> = [];
    visitSceneContent({ primitives: [primitive], resources: snapshot.scene.resources }, item => {
      if (item.animations) for (const track of item.animations) result.push(track);
    });
    return result;
  };
  frame.visitChanges((identity, before, after) => {
    const old = tracks(before, current);
    const candidate = tracks(after, next);
    if ((!old?.length && !candidate?.length) || runtimeStructuralEquals(old, candidate)) return;
    occurrences.push({
      identity,
      kind: !old?.length
        ? SceneAnimationOccurrenceChangeKind.Added
        : !candidate?.length
          ? SceneAnimationOccurrenceChangeKind.Removed
          : SceneAnimationOccurrenceChangeKind.Changed,
    });
  }, changedPaints);
  return { rootChanged: !runtimeStructuralEquals(current.scene.animations, next.scene.animations), occurrences };
};
