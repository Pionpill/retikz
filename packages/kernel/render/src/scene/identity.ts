import { assertNonEmptyString, formatPropertyPath, readPropertyPath } from '@retikz/foundation';
import type { PropertyPath } from '@retikz/foundation';
import type { CompileNamespaceKey, CompileOwnerKey, CompileProvenanceSnapshot } from '@retikz/reconciler';

import { RetikzRenderError, RetikzRenderErrorCode } from '../error';
import type { RuntimeScenePrimitive } from './types';

/** 从单次编译来源计算当前候选版本的图元身份 */
export const createPrimitiveIdentityIndex = (
  primitives: ReadonlyArray<RuntimeScenePrimitive>,
  provenance: CompileProvenanceSnapshot,
  revision: number,
): WeakMap<
  RuntimeScenePrimitive,
  Readonly<{ identity: SceneIdentity; semanticOwner: SceneIdentity; primitivePath: PropertyPath }>
> => {
  const candidates = new Set<CompileOwnerKey>();
  /** 每个作用域只记录名称的首次出现，遇到重复时将双方标为候选身份 */
  const namespaces = new Map<CompileNamespaceKey, Map<string, CompileOwnerKey>>();
  for (const [ownerKey, owner] of provenance.ownerMap) {
    if (owner.id === undefined) continue;
    let names = namespaces.get(owner.namespace);
    if (names === undefined) {
      names = new Map();
      namespaces.set(owner.namespace, names);
    }
    const firstOwner = names.get(owner.id);
    if (firstOwner === undefined) names.set(owner.id, ownerKey);
    else {
      candidates.add(firstOwner);
      candidates.add(ownerKey);
    }
  }
  const identities = new Map<CompileOwnerKey, SceneIdentity>();
  const identityOf = (key: CompileOwnerKey): SceneIdentity => {
    const cached = identities.get(key);
    if (cached !== undefined) return cached;
    const owner = provenance.ownerMap.get(key)!;
    const parent = owner.parent === undefined ? undefined : identityOf(owner.parent);
    const path =
      parent === undefined
        ? ['root']
        : owner.generated || owner.id === undefined || candidates.has(key)
          ? [...parent.path, 'candidate', String(revision), owner.kind, String(owner.index)]
          : [...parent.path, owner.kind, owner.id];
    const identity = createSceneIdentity(path);
    identities.set(key, identity);
    return identity;
  };
  const result = new WeakMap<
    RuntimeScenePrimitive,
    Readonly<{ identity: SceneIdentity; semanticOwner: SceneIdentity; primitivePath: PropertyPath }>
  >();
  const source = { primitives };
  for (const [key, owner] of provenance.ownerMap) {
    if (owner.emissions.length === 0) continue;
    const semanticOwner = identityOf(key);
    for (const emission of owner.emissions) {
      const primitive = readPropertyPath(source, emission.primitivePath) as RuntimeScenePrimitive | undefined;
      if (primitive === undefined) {
        throw new RetikzRenderError(
          RetikzRenderErrorCode.SceneTopologyInvalid,
          `Missing provenance primitive at ${formatPropertyPath(emission.primitivePath)}`,
        );
      }
      result.set(primitive, {
        primitivePath: emission.primitivePath,
        semanticOwner,
        identity: createSceneIdentity([...semanticOwner.path, 'emission', emission.role, String(emission.ordinal)]),
      });
    }
  }
  return result;
};

/** 创建并冻结身份及其路径副本，保留每个路径段的原始值 */
export const createSceneIdentity = (path: ReadonlyArray<string>): SceneIdentity => {
  const invalidPath = (): RetikzRenderError =>
    new RetikzRenderError({
      code: RetikzRenderErrorCode.SceneIdentityInvalid,
      message: 'Invalid runtime identity path',
      cause: path,
    });
  if (path.length === 0) throw invalidPath();
  for (let index = 0; index < path.length; index += 1) {
    if (!(index in path)) throw invalidPath();
    assertNonEmptyString(path[index], `Runtime identity path segment ${index}`, invalidPath);
  }
  return Object.freeze({ path: Object.freeze([...path]) });
};

/** 按路径长度、顺序和每段的字符串值比较身份 */
export const sceneIdentityEquals = (left: SceneIdentity, right: SceneIdentity): boolean =>
  left.path.length === right.path.length && left.path.every((segment, index) => segment === right.path[index]);

/** 由非空字符串路径标识的 Scene 身份 */
export type SceneIdentity = Readonly<{ path: ReadonlyArray<string> }>;
