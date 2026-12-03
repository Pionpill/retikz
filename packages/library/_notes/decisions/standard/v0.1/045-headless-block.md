---
description: Standard 公开可组合的 Block 结构、键值行和内容预设；外部关系按显式 id 引用真实区域，不声明端口。
keywords: Block、Section、BlockField、显式引用、NodeTarget、无头组合
---

# ADR-045：可自由组合、可引用内容区域的 Block

- 状态：Accepted（设计；不表示实现或发布）
- 决策日期：2026-12-03
- 关联：[Standard 路线图](../../../roadmaps/standard/v0.1.md) · [内部结构框架](./044-block-composition.md) · [Standard 设计](../../../architecture/standard-library-design.md)

## 背景与取舍

[Flowgen 的 Webhook 卡片](https://dribbble.com/shots/26677204-Flowgen-Workflow-Automation-Dashboard) 在同一容器内组合配置键值行、单行输入摘要和多行输出说明。代码说明图也需要标题、签名和有序说明，但不需要工作流执行模型。让作者直接组合内容，比为每种实体发布一套允许字段及排序规则更合适。

本决策替代 ADR-044 的私有发布边界，保留其 Surface、Flex、普通 Node 及有序内容的组合方式。Standard 提供外观和可定位的绘图区域；Graph 拥有 Relation，Kernel 拥有对象引用和锚点解析。源码解析、执行、自动路由、编辑器交互及 ClassBlock 等高层实体均不在此契约内。

## 作者契约

Standard、Standard Vanilla、Standard React 经各自的 `/block` 入口提供等价的组合能力。持久化输入为 JSON-safe 绘图内容；宿主简写不得改变下层语义。

| 构件                                                                                                                        | 行为                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Block、BlockHeader、BlockContent、BlockFooter、BlockSection                                                                 | 外框与开放区域。按 children 声明顺序排列，可缺省、重复或重排，不维护第二份分区顺序。允许直接包含合法绘图 child。            |
| BlockTitle、BlockDescription                                                                                                | 普通文字角色；Header 可含前置图标和辅助内容。分类标签只是辅助绘图，不生成身份。                                             |
| BlockField                                                                                                                  | 值必填，名称可选；省略名称时值从行首开始，不保留标签列或列间距；同组的值列对齐，长文本在值列内换行，可用绘图 child 表达值。 |
| BlockInputSection、BlockOutputSection、BlockLogicSection、BlockConstructorSection、BlockMethodSection、BlockPropertySection | 分区呈现预设，不是领域实体。可覆盖标题，放入标题行摘要、有序内容或二者。没有父类型、输入输出配对或执行语义限制。            |

Header 以 `prefix` / `suffix` 接收主体前后的任意绘图，取代旧槽名。两者缺省不占位，默认与主体顶部对齐，使用 8px 圆角、无描边、14px 主题色文字和同色 12% 不透明度背景。Block 的 `color` 默认是蓝色 `#2563eb`，不改变正文或分区摘要。

例如 Webhook 依次组合 Header、含三个 Field 的配置区、带摘要的 Input、含两个无标签 Field 的 Transform Logic、含两个带标签 Field 的 Output。移动 Output 不改变其内容或身份。高层包可用同一公开入口封装更严格的实体，不得依赖私有结构。

## 显式引用与失败语义

Block 的 `id: 'a'` 引用外框；其中 Section 的 `id: 'b'` 允许外部通过 `{ id: 'b', anchor: 'right' }` 连接 **Section 自身边界**。不生成 `a.b`，不创建 BlockPort、端口表或隐藏代理节点。重排、移动或改标题不改变目标身份。未命名区域不会因其位置获得名字。

可见性、重名和缺失引用沿用普通 Scope / NodeTarget：需要对外连接的 Section 应使用可见作用域内唯一的 id，不置于隔离该 id 的 localNamespace 内。缺失目标不回退外框。布局与变换由既有编译链处理，不更改 Kernel 或 Graph。

三包产出相同的 Surface、Flex 和普通 Node；序列化结果使用已有 schema 和 definition，不新增可持久化的 Block 类型。
