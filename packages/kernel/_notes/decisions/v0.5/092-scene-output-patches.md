---
description: Reconciler 从已提交的绘图输出生成有序补丁，Render 用快照建立基线、用补丁更新宿主，无需比较两份完整场景
keywords: SceneCommit、SceneOutputPatch、SceneIdentity、增量渲染、图元身份、版本基线、局部提交
---

# ADR-092：Reconciler 向 Render 提交场景输出补丁

- 状态：Accepted
- 接受日期：2026-11-29
- 决策日期：2026-11-29
- 关联：[Kernel v0.5](../../roadmaps/v0.5.md)、[场景补丁](./014-scene-patch-renderer.md)、[会话提交边界](./064-remove-runtime.md)、[依赖调度](./084-weave-prepared-dependency-scheduling.md)、[Composite 局部输出](./091-composite-keyed-output-changes.md)

## 决策

Reconciler 负责回答“相对上一次成功发布，最终画面中的哪些对象变了”；Render 负责回答“为了显示这些变化，宿主要做什么”。例如移动一个节点，关联连线可能也要更新；反过来，修改作者输入可能完全不改画面。直接转发 WeaveElementPatch 或 CompositeOutputPatch 都不能作为最终输出契约。

Reconciler 在准备提交时从受影响的编译输出形成候选补丁，涵盖间接依赖、绘制顺序、资源和根状态。既不把访问过的元素当成已变化图元，也不要求求出字段级最小差异。可以完整更新受影响的图元自身，但不能为了发现变化而重新比较两棵完整 Scene。Core 继续拥有后端无关的绘图内容；身份与版本化输出协议属于 Reconciler，不引入反向依赖。来源表、缓存和编译诊断不随补丁传给 Render。

## 提交数据

同一目标只接收一种候选消息：全量快照或增量批次，二者互斥。以下为跨包数据形状；宿主配置独立于绘图消息，与其在同一事务内生效。

```ts
type SceneRootPatch = Readonly<Partial<Omit<Scene, 'primitives'>>>;

type SceneCommit =
  | Readonly<{ kind: 'snapshot'; revision: number; scene: Scene; identities: ReadonlyArray<SceneBinding> }>
  | Readonly<{
      kind: 'patch';
      baseRevision: number;
      revision: number;
      patches: ReadonlyArray<SceneOutputPatch>;
      root?: SceneRootPatch;
    }>;

type SceneBinding = Readonly<{ identity: SceneIdentity; semanticOwner: SceneIdentity }>;
type SceneSubtree = Readonly<{ primitive: ScenePrimitive; identities: ReadonlyArray<SceneBinding> }>;
```

身份表与所携图元树按绘制顺序前序一一对应；子树表第一项就是子树根，文档根使用 Reconciler 导出的保留身份 `SCENE_ROOT_IDENTITY`，不占数组位置。每项只给图元身份与事件所需的语义归属。父子、顺序、路径和公开绘图 id 均可从树读取，不另存一份。身份表针对绘制树，不把资源表内的内容当作可独立移动的树节点。

首次挂载、采用已有宿主或显式完整替换以快照建立新基线。普通更新只交补丁，不附下一帧快照；资源清空、只改配置、输出不变均无需以整图替换表达。若会话确实发布新版本但画面未变，可发空列表；未发起发布的空输入不必递增版本。仅静态绘图仍直接消费 Scene；未接渲染目标的会话不必为此维护宿主基线。显式读取完整编译结果的能力不变。

后端的 `read()` 只交回 `RendererReceipt`：已提交的 `revision` 和可选动画控制器，不回传完整场景。提交目标在发布前核对版本；回执过期或读取失败均回滚。`RenderTarget.read().snapshot` 始终来自 Render 自己维护的成功基线。这验证提交版本，不证明后端实际像素或 DOM 与 Scene 相同。

| SceneOutputPatch.kind | 载荷                               | 语义                                                                                                                        |
| --------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| insert                | parent, before?, subtree           | 插入新的完整子树；before 是目的父级下现存的后继兄弟身份，省略即追加。子孙不另发插入。                                       |
| remove                | identity                           | 移除该节点及其后代；无须携带旧图元或旧边界。                                                                                |
| move                  | identity, parent, before?          | 保留节点及后代身份，仅改变父级或兄弟顺序；坐标或变换变化不属于 move。                                                       |
| update                | identity, semanticOwner, primitive | 替换同类别图元的完整自身属性与归属。叶子携带完整图元，group 不含 children；未提供的可选属性即清除。不替换、复制或重排孩子。 |

场景根级变更（`layout`、`resources`、`animations`）不再混入图元补丁列表，而是汇总到 `SceneCommit.root?: SceneRootPatch`：

| `SceneRootPatch` 字段 | 语义                                                                               |
| --------------------- | ---------------------------------------------------------------------------------- |
| `layout?`             | 替换 Scene 布局边界。                                                              |
| `resources?`          | 替换分类资源集合；空集合表示清空，消费者应反映仍使用同一资源 id 的图元的外观变化。 |
| `animations?`         | 替换根动画轨道；空数组表示清除，不代表清空图元自身动画。                           |

所有图元地址均为运行时身份，非作者 id、Composite key 或数组下标。只要 Reconciler 能关联同一已提交来源及同一输出图元，重排、前插或版本递增均不使其改名；不能仅凭相同下标、重名 id 或相似几何冒认同一图元。不具备可靠关联或发生类别变化时，对受影响部分移除后插入，使用新身份。不能因为某个匿名分支无法匹配，就让无关分支全部换身份。首次挂载时建立的身份与后续补丁使用同一身份域；完整换树不承诺保留旧树的身份。

## 顺序、失败与宿主行为

- 批次相对同一目标当前已提交的基线，revision 为 baseRevision 的下一版。身份仅在所属会话基线内有效；复用宿主时先以快照建立新会话基线，不把旧会话的补丁应用到新树。宿主版本若需映射，由边界统一处理，不重写图元身份。
- 按列表顺序解释结构：父级、目标和锚点届时必须存在，锚点必须属于目的父级；拒绝重复存活身份、移入后代、修改文档根等非法操作。引用资源和根状态以整个候选帧为准，中间态不可见。Render 不排序猜意图，不靠全树重放对比下一帧来证明可信补丁。
- 准备不发布；宿主应用、事件绑定、动画控制和编译版本共同成功才发布。基线不符直接拒绝，不暗中补取全图；失败且回滚成功时继续保留旧帧、身份与版本，仍可相对原基线重试。回滚失败沿用会话 broken 语义，不伪报新帧成功。
- 内置和第三方 renderer 消费同一契约。SVG 可保留未变的宿主节点；Canvas 自行处理旧新覆盖、重叠、裁剪及混合，可局部或整帧重绘。重绘是后端选择，不要求 Reconciler 给像素矩形，也不允许后端为发现图元变化再扫描两帧。需要完整内容的后端可由已提交状态和本批更新取得，不能要求每个局部提交都附全量副本。

## 影响

本提案获批实施后，调整 [014](./014-scene-patch-renderer.md) 与 [064](./064-remove-runtime.md) 中由 Render 组装整帧、接收补丁及完整目标快照的契约，补齐 [084](./084-weave-prepared-dependency-scheduling.md) 明确未覆盖的输出阶段。SceneOutputPatch 只保留 Reconciler 一处公开所有权；Render 不保留旧协议、嵌套 replaceScene 或旧名兼容导出。第三方提交目标与 renderer 需适配新提交边界。React / Vanilla 使用同一宿主路径，不新增作者输入字段，不改变 Composite 的局部声明或静态 Scene 语义。
