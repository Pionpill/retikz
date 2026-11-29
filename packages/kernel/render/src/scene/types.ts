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

/** insert/update operation 携带的相对 Scene subtree */
export type SceneRuntimeSubtree = Readonly<{
  /** 对应 subtree primitive 的 root identity */
  root: SceneIdentity;
  /** 子树根图元 */
  primitive: ScenePrimitive;
  /** 以 subtree root 为原点的相对 topology */
  topology: ReadonlyArray<SceneRuntimeSubtreeNode>;
}>;

/** Scene Patch 的规范化原子 operation */
export type ScenePatchOperation =
  | Readonly<{
      /** operation 判别符 */
      kind: 'insert';
      /** 接收 subtree root 的 next parent identity */
      parent: SceneIdentity;
      /** next topology 中同 parent 的后继 sibling，缺省时追加到末尾 */
      before?: SceneIdentity;
      /** 待插入的完整相对 Scene subtree */
      subtree: SceneRuntimeSubtree;
    }>
  | Readonly<{
      /** operation 判别符 */
      kind: 'update';
      /** 替换 primitive 与 descendants 的完整相对 Scene subtree */
      subtree: SceneRuntimeSubtree;
    }>
  | Readonly<{
      /** operation 判别符 */
      kind: 'remove';
      /** 被移除的现有 subtree root identity */
      identity: SceneIdentity;
    }>
  | Readonly<{
      /** operation 判别符 */
      kind: 'move';
      /** 保持自身与 descendants identity 不变的现有 subtree root */
      identity: SceneIdentity;
      /** subtree root 的 next parent identity */
      parent: SceneIdentity;
      /** next topology 中同 parent 的后继 sibling，缺省时移动到末尾 */
      before?: SceneIdentity;
    }>
  | Readonly<{
      /** operation 判别符 */
      kind: 'setLayout';
      /** 完整 next Scene layout */
      layout: Scene['layout'];
    }>
  | Readonly<{
      /** operation 判别符 */
      kind: 'setResources';
      /** 完整分类资源，两个空集合表示清除全部资源 */
      resources: Scene['resources'];
    }>
  | Readonly<{
      /** operation 判别符 */
      kind: 'setAnimations';
      /** 完整 next root animation tracks，空数组表示清除全部根动画 */
      animations: Scene['animations'];
    }>
  | Readonly<{
      /** operation 判别符 */
      kind: 'replaceScene';
      /** 替换 current 的完整 next snapshot，必须是 Patch 中唯一 operation */
      snapshot: SceneRuntimeSnapshot;
    }>;

/** 从 current revision 原子转换到 candidate revision 的 Scene Patch */
export type ScenePatch = Readonly<{
  /** Patch 所基于的 current revision */
  baseRevision: number;
  /** Patch 应发布的 candidate revision */
  nextRevision: number;
  /** 按规范化顺序执行的 operations */
  operations: ReadonlyArray<ScenePatchOperation>;
}>;
