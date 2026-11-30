import type { GroupPrimitive, IRAnimationTrack, Scene, ScenePrimitive, SceneResources } from '@retikz/core';
import type { BoundsRect } from '@retikz/math';

import type { SceneIdentity } from '../compile';

/** 一个最终图元在提交会话中的身份与事件归属 */
export type SceneBinding = Readonly<{
  /** 图元身份，独立于其数组位置和公开 id */
  identity: SceneIdentity;
  /** 产生该图元的语义实体 */
  semanticOwner: SceneIdentity;
}>;

/** 新插入的绘制子树；身份表与图元按前序一一对应 */
export type SceneSubtree = Readonly<{
  /** 子树根图元 */
  primitive: ScenePrimitive;
  /** 包括根在内的子树成员身份 */
  identities: ReadonlyArray<SceneBinding>;
}>;

/** 完整图元自身属性；结构由插入、移动和删除补丁独立更新 */
type ScenePrimitiveOwn =
  | Exclude<ScenePrimitive, GroupPrimitive>
  | (Omit<GroupPrimitive, 'children'> & { children?: never });

/** 相对已提交场景的单条输出变更 */
export type SceneOutputPatch =
  | Readonly<{ kind: 'insert'; parent: SceneIdentity; before?: SceneIdentity; subtree: SceneSubtree }>
  | Readonly<{ kind: 'remove'; identity: SceneIdentity }>
  | Readonly<{ kind: 'move'; identity: SceneIdentity; parent: SceneIdentity; before?: SceneIdentity }>
  | Readonly<{ kind: 'update'; primitive: ScenePrimitiveOwn } & SceneBinding>
  | Readonly<{ kind: 'setLayout'; layout: BoundsRect }>
  | Readonly<{ kind: 'setResources'; resources: SceneResources }>
  | Readonly<{ kind: 'setAnimations'; animations: ReadonlyArray<IRAnimationTrack> }>;

/** 渲染提交消息；快照建立基线，补丁只携带相对指定基线的有序变化 */
export type SceneCommit =
  | Readonly<{ kind: 'snapshot'; revision: number; scene: Scene; identities: ReadonlyArray<SceneBinding> }>
  | Readonly<{ kind: 'patch'; baseRevision: number; revision: number; patches: ReadonlyArray<SceneOutputPatch> }>;
