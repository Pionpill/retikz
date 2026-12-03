import { assertNonEmptyString } from '@retikz/foundation';

import { RetikzReconcilerError, RetikzReconcilerErrorCode } from '../../error';
import type {
  CompileNamespaceKey,
  CompileOwnerKey,
  CompileProvenanceOwner,
  CompileSceneOccurrence,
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
    assertNonEmptyString(path[index], `Runtime identity path segment ${index}`, invalidPath);
  }
  return Object.freeze({ path: Object.freeze([...path]) });
};

/** 内部快路径：由本模块已验证非空段构造的身份，免重复逐段校验 */
const createTrustedSceneIdentity = (path: Array<string>): SceneIdentity => Object.freeze({ path: Object.freeze(path) });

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

/** 跨包提交协议保留的文档根身份，不对应任何绘制图元 */
export const SCENE_ROOT_IDENTITY = createSceneIdentity(['root']);

/** 在单次提交内复用同一来源身份，不引入渲染宿主状态 */
export const createSceneBindingResolver = (revision: number | string) => {
  const owners = new Map<SceneOwnerPath, SceneIdentity>();
  return ({ ownerPath, emission }: CompileSceneOccurrence) => {
    let semanticOwner = owners.get(ownerPath);
    if (semanticOwner === undefined) {
      semanticOwner = createTrustedSceneIdentity(ownerPath.map(segment => segment ?? String(revision)));
      owners.set(ownerPath, semanticOwner);
    }
    return {
      identity: createTrustedSceneIdentity([
        ...semanticOwner.path,
        'emission',
        emission.role,
        String(emission.ordinal),
      ]),
      semanticOwner,
    };
  };
};

/** 将最终图元的身份绑定到提交版本；不读取 Scene 或重新遍历来源树 */
export const resolveSceneTopology = (provenance: CompileSceneProvenance, revision: number) => {
  const bind = createSceneBindingResolver(revision);
  const topology: Array<SceneOccurrence> = [];
  for (const occurrence of provenance.occurrences) {
    const { emission, parentIndex, publicId } = occurrence;
    topology.push(
      Object.freeze({
        ...bind(occurrence),
        parent: parentIndex === undefined ? SCENE_ROOT_IDENTITY : topology[parentIndex].identity,
        primitivePath: emission.primitivePath,
        ...(publicId === undefined ? {} : { publicId }),
      }),
    );
  }
  return Object.freeze({ root: SCENE_ROOT_IDENTITY, topology: Object.freeze(topology) });
};
