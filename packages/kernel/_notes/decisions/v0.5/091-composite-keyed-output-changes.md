---
description: Composite 以同父稳定 key 关联前后输出，在有已提交基线时可只声明改变的子项，由 Reconciler 处理依赖与原子提交
keywords: CompositeDefinition、CompositeCompileResult、稳定 key、局部输出、memo、Weave
---

# ADR-091：Composite 稳定输出身份与局部替换

- 状态：Accepted
- 决策日期：2026-11-27
- 关联：[Kernel v0.5](../../roadmaps/v0.5.md)、[089 · Composite 自主管理 pipeline 状态](./089-incremental-composite-contract.md)、[Drawing 能力边界](../../architecture/core-drawing-complete.md)

## 背景与目标

一万个格子中只有 B 改色时，作者可能已经知道 B 是唯一变化项。[089](./089-incremental-composite-contract.md) 允许作者借助私有 memo 省去重复计算，却仍要求返回完整 children。即便其余格子全部命中缓存，作者和执行器仍可能把整组输出走一遍。稳定 key 能回答“哪一个旧结果是 B”，不能回答“这次是不是只有 B 变了”。

## 1. 为输出子项建立同父身份

普通图元、Scope 和嵌套组件都可直接声明字符串 key。回调句柄可用 context.keyed(key, child)，createScope 也可在 props 中直接写 key。源声明与组件输出都支持 key，默认取直接子项的 String(index)。元素身份的 key 只在兄弟之间比较，不按元素类型分组；不同父级可以重复。同父重复会告警，target 选择最后一项，冲突项不按重复身份复用。显式 key 跟随同父元素，下标只标识位置。key 不发布几何，也不改变诊断位置。name 若存在则由领域解释，不参与统一操作寻址。

## 2. compile 支持返回局部 patches

沿用 CompositeDefinition 的单一 compile 入口。Core 定义两种互斥的输出声明：完整 children，或相对于**同一作者实例上一次成功提交**的局部替换。首次编译、未匹配实例及强制全算只接受完整声明。context.canPatch 表示本轮是否允许返回 patches；为 false 时不得返回 patches，为 true 时仍可返回完整 children；可选的 memo 不是基线凭据。

compile(composite, context, memo?) 仍接收本轮完整输入、编译上下文和可选的作者私有 memo，不新增变更列表入参。返回子项时，children 与 patches 必须二选一；只请求尺寸贡献的既有分支不变。

**操作地址。** parent 取当前 Composite 实例输出树中 Scope 的显式 key，不取绘图 id 或默认下标。显式 Scope key 在同一作者的整棵输出树中重复即报错，整批不提交；不同实例（包括嵌套作者）互不冲突。仅为补丁寻址不需要声明绘图 id，也不触发具名 Scope 的包络计算。不传 parent 时使用作者输出根；target 取直接子项的 key。另一种互斥地址是单独的 { id }：按整个 Scene 的声明顺序查找最后一个同名元素；删除后前一个重新可见。两种形式都只能修改当前作者拥有的声明，不得因命中外部声明而回退。插入或移动目的中的 id 定位锚点元素，必须用 position 指定在其前后插入，即使命中 Scope 也不会进入其内部；在 Scope 内尾插使用 { parent }；不需要额外的类型字段。操作寻址独立于绘图引用的 localNamespace；具名 Scope 的几何语义不变。

| 操作    | 寻址                                                                     | 内容                                               |
| ------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
| insert  | id 或同父 target 指定锚点时必须给 position；无锚点时在 parent 或根内尾插 | 按顺序插入 content 数组                            |
| remove  | target 选直接子项；省 target 选 parent 指定的整个 Scope，两者不能都省    | 删除选中子树                                       |
| replace | 同 remove                                                                | 用单个 content 替换，保留原槽位身份及顺序          |
| move    | from 同 remove，to 同 insert                                             | 移动原声明；同父重排保留显式 key，跨父按新环境编译 |

remove 的 id 或 target 也可传字符串数组：先按本条操作开始时的候选树定位，再去重删除；不是逐次解释下标。replace 和 move.from 仍只接受单选。

例如单格改色只需 `{ kind: 'replace', parent: 'B', target: 'body', content: redNode }`。只写 parent 的目标含义取决于角色：from 选 Scope 本身，to 选其子列表末尾。不能选中或移动输出根，不能把 Scope 移入自身或后代。指向自身前后的同父移动不改变顺序。

每条操作相对前一条完成后的候选树求值。新插入的 Scope 可立即按显式 key 寻址；替换保留槽位 key，绘图 id 独立更新；删除后重新解析同名声明。顺序变化后默认 key 重新按下标生成，与显式 key 共用命名空间。空 patches 表示作者声明未变。补丁不能越过嵌套 Composite 的作者边界，不是对外部调用方开放的源树操作。

**谁变了、影响谁。** 作者从已知写入、少量输入比较或私有 memo 判定领域影响；不能确定时返回完整声明。改 B 的填充色可能只换正文，改 B 的宽度则可能改变 B 的背景线及所有右侧格子的绝对坐标，这些都必须体现在声明中。框架不推断任意作者代码的字段依赖，也不通过重跑全量来验证作者是否漏报。Reconciler 对未提及项沿用的是**声明**，不是无条件沿用旧几何：继承环境、名称、锚点或布局依赖变化时，仍须更新实际消费者。

**与普通元素更新的边界。** 普通 Node、Path、Scope 或 Coordinate 作为 Composite 输出时都可成为替换目标。对于直接写入源场景的元素，调用方已有 SceneReconciler.update 的局部批次入口；它修改源声明，而这里的 patches 描述作者生成的输出。两者都可按变化调度并传播依赖，但不混用地址，也不因此改变完整编译结果的读取契约。

## 行为、失败语义与兼容性

- 局部替换只改变 children 的表达方式。memo、artifact、布局占用和对齐线仍按完整结果原有规则解释，不是字段补丁。整批输出、名称、来源及 memo 同时提交；任何一项失败均不推进基线。试算与 replay 句柄仍只在本轮回调有效。
- 无基线却返回 patches、命中外部作者、目的容器不是 Scope、找不到 scope 或锚点、替换时更改槽位 key、产生环的移动都是错误；整个批次均不生效。重试针对最后成功的基线。
- 已有只返回 children 的定义不需修改。React 与 Vanilla 使用同一 Definition，不新增宿主写入 API 或渲染器补丁协议。
- 对已知单项变化，定位和提交局部声明不应要求重新枚举未变化的兄弟。作者自己扫描输入、真实依赖传播、顺序变化和消费者索取完整平铺结果均有各自成本；不承诺整次渲染恒为 O(1)。
