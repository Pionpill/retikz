import { assertNonEmptyString } from '@retikz/foundation';

import { RetikzReconcilerError, RetikzReconcilerErrorCode } from '../../error';
import type {
  CompileNamespaceKey,
  CompileOwnerKey,
  CompileProvenanceOwner,
  CompileSceneProvenance,
  SceneIdentity,
  SceneOccurrence,
  SceneOwnerPath,
} from './types';

/** 创建并冻结身份及其路径副本，保留每个路径段的原始值 */
export const createSceneIdentity = (path: ReadonlyArray<string>): SceneIdentity => {
  const invalidPath = (): RetikzReconcilerError =>
    new RetikzReconcilerError({
      code: RetikzReconcilerErrorCode.Compile,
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

/** 在最终命名空间中判重；路径中的 null 在提交时绑定实际版本 */
export const createOwnerPathResolver = (
  owners: ReadonlyMap<CompileOwnerKey, Omit<CompileProvenanceOwner, 'emissions'>>,
) => {
  const candidates = new Set<CompileOwnerKey>();
  /** 每个作用域只记录名称的首次出现，遇到重复时将双方标为候选身份 */
  const namespaces = new Map<CompileNamespaceKey, Map<string, CompileOwnerKey>>();
  for (const [ownerKey, owner] of owners) {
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
  const identities = new Map<CompileOwnerKey, SceneOwnerPath>();
  const identityOf = (key: CompileOwnerKey): SceneOwnerPath => {
    const cached = identities.get(key);
    if (cached !== undefined) return cached;
    const owner = owners.get(key)!;
    const parent = owner.parent === undefined ? undefined : identityOf(owner.parent);
    const path =
      parent === undefined
        ? ['root']
        : owner.generated || owner.id === undefined || candidates.has(key)
          ? [...parent, 'candidate', null, owner.kind, String(owner.index)]
          : [...parent, owner.kind, owner.id];
    Object.freeze(path);
    identities.set(key, path);
    return path;
  };

  return identityOf;
};

const root = createSceneIdentity(['root']);

/** 将最终图元的身份绑定到提交版本；不读取 Scene 或重新遍历来源树 */
export const resolveSceneTopology = (provenance: CompileSceneProvenance, revision: number) => {
  const owners = new Map<SceneOwnerPath, SceneIdentity>();
  const topology: Array<SceneOccurrence> = [];
  for (const { ownerPath, emission, parentIndex, publicId } of provenance.occurrences) {
    let semanticOwner = owners.get(ownerPath);
    if (semanticOwner === undefined) {
      semanticOwner = createSceneIdentity(ownerPath.map(segment => segment ?? String(revision)));
      owners.set(ownerPath, semanticOwner);
    }
    topology.push(
      Object.freeze({
        identity: createSceneIdentity([...semanticOwner.path, 'emission', emission.role, String(emission.ordinal)]),
        semanticOwner,
        parent: parentIndex === undefined ? root : topology[parentIndex].identity,
        primitivePath: emission.primitivePath,
        ...(publicId === undefined ? {} : { publicId }),
      }),
    );
  }
  return Object.freeze({ root, topology: Object.freeze(topology) });
};
