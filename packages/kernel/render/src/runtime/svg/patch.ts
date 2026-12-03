import type { Scene, ScenePrimitive } from '@retikz/core';
import { encodePropertyPath } from '@retikz/foundation';
import type { SceneCommit, SceneIdentity, SceneOutputPatch } from '@retikz/reconciler';

import type { SvgNode } from '../../svg';
import type { SceneRuntimeSnapshot } from '../scene-frame';
import type { SceneIdentityMap } from '../shared';

export const primitiveHasAnimation = (primitive: ScenePrimitive): boolean =>
  (primitive.animations?.length ?? 0) > 0 ||
  (primitive.type === 'group' && primitive.children.some(child => primitiveHasAnimation(child)));

export const primitiveNeedsDerivedResource = (primitive: ScenePrimitive): boolean => {
  const candidate = primitive as ScenePrimitive & Readonly<Record<string, unknown>>;
  if (
    Reflect.get(candidate, 'shadow') !== undefined ||
    Reflect.get(candidate, 'clipRef') !== undefined ||
    Reflect.get(candidate, 'arrowStart') !== undefined ||
    Reflect.get(candidate, 'arrowEnd') !== undefined
  ) {
    return true;
  }

  if (primitive.type === 'group') return primitive.children.some(child => primitiveNeedsDerivedResource(child));

  return false;
};

/** 判断 snapshot 是否可安全执行 entity 级 DOM patch */
export const simpleScenes = new WeakMap<Scene, boolean>();

export const supportsEntityPatch = (snapshot: SceneRuntimeSnapshot): boolean => {
  const cached = simpleScenes.get(snapshot.scene);
  if (cached !== undefined) return cached;
  const supported =
    snapshot.scene.animations.length === 0 &&
    snapshot.scene.resources.paints.length === 0 &&
    snapshot.scene.resources.clips.length === 0 &&
    !snapshot.scene.primitives.some(
      primitive => primitiveHasAnimation(primitive) || primitiveNeedsDerivedResource(primitive),
    );
  simpleScenes.set(snapshot.scene, supported);
  return supported;
};

export type ScenePatch = Extract<SceneCommit, { kind: 'patch' }>;

export const canApplyEntityPatch = (
  current: SceneRuntimeSnapshot | undefined,
  patch: ScenePatch | undefined,
  next: SceneRuntimeSnapshot,
): patch is ScenePatch =>
  current !== undefined &&
  patch !== undefined &&
  supportsEntityPatch(current) &&
  supportsEntityPatch(next) &&
  patch.patches.every(
    outputPatch =>
      outputPatch.kind === 'insert' ||
      outputPatch.kind === 'update' ||
      outputPatch.kind === 'remove' ||
      outputPatch.kind === 'move',
  );

export type EntitySceneOutputPatch = Extract<
  SceneOutputPatch,
  Readonly<{ kind: 'insert' | 'update' | 'remove' | 'move' }>
>;

/** prepare 已解析完成、commit 无需再判断字段是否存在的 entity mutation plan */
export type PreparedEntityPatch =
  | Readonly<{ kind: 'remove'; element: SVGElement }>
  | Readonly<({ kind: 'move' } | { kind: 'insert' }) & { element: SVGElement; parent: Node; before: Node | null }>
  | Readonly<{ kind: 'update'; descriptor: SvgNode; element: SVGElement; existing: SVGElement; group: boolean }>;

/** 事务内的新宿主立即参与后续寻址；只在提交时切换实际索引项 */
export const stageSvgElements = (current: SceneIdentityMap<SVGElement>) => {
  const edits = new Map<string, { identity: SceneIdentity; before?: SVGElement; next?: SVGElement }>();
  const get = (identity: SceneIdentity) => {
    const entry = edits.get(encodePropertyPath(identity.path));
    return entry ? entry.next : current.get(identity);
  };
  const put = (identity: SceneIdentity, next?: SVGElement) => {
    const key = encodePropertyPath(identity.path);
    const prior = edits.get(key);
    edits.set(key, { identity, before: prior ? prior.before : current.get(identity), next });
    return true;
  };
  const apply = (side: 'before' | 'next') => {
    for (const entry of edits.values()) {
      current.delete(entry.identity);
      const element = entry[side];
      if (element) current.set(entry.identity, element);
    }
  };
  return {
    get,
    has: (id: SceneIdentity) => get(id) !== undefined,
    set: put,
    delete: (id: SceneIdentity) => put(id),
    publish: () => apply('next'),
    restore: () => apply('before'),
    isPrepared: (identity: SceneIdentity) => edits.has(encodePropertyPath(identity.path)),
  };
};
