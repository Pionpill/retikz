import type { Scene, ScenePrimitive } from '@retikz/core';
import type { PropertyPath } from '@retikz/foundation';
import type { SceneIdentity, SceneOccurrence } from '@retikz/reconciler';

/** Patch subtree 中一个相对 primitive occurrence 的 Runtime topology */
export type SceneRuntimeSubtreeNode = Readonly<{
  /** subtree 内稳定 identity */
  identity: SceneIdentity;
  /** 产生该 primitive 的语义 owner */
  semanticOwner: SceneIdentity;
  /** subtree 内父 occurrence，root 缺省 */
  parent?: SceneIdentity;
  /** 相对子树根图元的属性路径；根为 []，子项为 ['children', index] */
  primitivePath: PropertyPath;
  /** 可选用户公开 id */
  publicId?: string;
}>;

/** Runtime participant 消费的完整 Scene 与 identity topology */
export type SceneRuntimeSnapshot = Readonly<{
  /** snapshot 所属 session revision */
  revision: number;
  /** 按只读契约消费的完整 Scene */
  scene: Scene;
  /** 不对应 Scene primitive 的 document root identity */
  root: SceneIdentity;
  /** 与 Scene primitive occurrences 严格双射的 topology */
  topology: ReadonlyArray<SceneOccurrence>;
}>;

/** insert/update patch 携带的相对 Scene subtree */
export type SceneRuntimeSubtree = Readonly<{
  /** 对应 subtree primitive 的 root identity */
  root: SceneIdentity;
  /** 子树根图元 */
  primitive: ScenePrimitive;
  /** 以 subtree root 为原点的相对 topology */
  topology: ReadonlyArray<SceneRuntimeSubtreeNode>;
}>;
