import type { GroupPrimitive, Scene, ScenePrimitive } from '@retikz/core';

import type { SceneIdentity } from '../../execute';
import type { WeaveEntry } from '../shared';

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
export type ScenePrimitiveOwn =
  | Exclude<ScenePrimitive, GroupPrimitive>
  | (Omit<GroupPrimitive, 'children'> & { children?: never });

/** 场景根级变更；省略字段表示相对基线未变化 */
export type SceneRootPatch = Readonly<Partial<Omit<Scene, 'primitives'>>>;

/** 相对已提交场景的单条图元输出变更 */
export type SceneOutputPatch =
  | Readonly<{ kind: 'insert'; parent: SceneIdentity; before?: SceneIdentity; subtree: SceneSubtree }>
  | Readonly<{ kind: 'remove'; identity: SceneIdentity }>
  | Readonly<{ kind: 'move'; identity: SceneIdentity; parent: SceneIdentity; before?: SceneIdentity }>
  | Readonly<{ kind: 'update'; primitive: ScenePrimitiveOwn } & SceneBinding>;

/** 渲染提交消息；快照建立基线，补丁只携带相对指定基线的有序变化 */
export type SceneCommit =
  | Readonly<{ kind: 'snapshot'; revision: number; scene: Scene; identities: ReadonlyArray<SceneBinding> }>
  | Readonly<{
      kind: 'patch';
      baseRevision: number;
      revision: number;
      patches: ReadonlyArray<SceneOutputPatch>;
      root?: SceneRootPatch;
    }>;

/** 只在事务成功后发布与消息对应的下一版匹配基线 */
export type PreparedWeaveSceneOutput = Readonly<{ message: SceneCommit; publish: () => void }>;

/** 当前绘制位置；只在本批输出已完成排序后使用 */
export type OutputRow = {
  binding: SceneBinding;
  primitive: ScenePrimitive;
  parent: SceneIdentity;
  before?: SceneIdentity;
  index: number;
  depth: number;
  author: WeaveEntry;
  slot: string;
  children?: Array<OutputRow>;
};

/** 只保留下一次身份匹配、属性比较和移动判断需要的旧事实 */
export type PublishedRow = Pick<OutputRow, 'binding'> & {
  own: ScenePrimitiveOwn;
};

/** 已发布图元在父级绘制序列中的双向链表指针 */
export type OutputOrderLink = {
  parent: SceneIdentity;
  previous?: SceneIdentity;
  next?: SceneIdentity;
};
