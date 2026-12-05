---
description: Standard 公开可组合的 Block 结构、键值行和内容预设；外部关系按显式 id 引用真实区域，不声明端口。
keywords: Block、Section、BlockField、显式引用、NodeTarget、无头组合
---

# ADR-045：可自由组合、可引用内容区域的 Block

- 状态：Accepted（设计；不表示实现或发布）
- 更新：[ADR-046](./046-block-ownership.md) 统一基础 Block 和代码卡片的发布归属；本文的基础结构契约继续有效。
- 决策日期：2026-12-03
- 关联：[Standard 路线图](../../../roadmaps/standard/v0.1.md) · [内部结构框架](./044-block-composition.md) · [Standard 设计](../../../architecture/standard-library-design.md)

## 背景与取舍

[Flowgen 的 Webhook 卡片](https://dribbble.com/shots/26677204-Flowgen-Workflow-Automation-Dashboard) 在同一容器内组合配置键值行、单行输入摘要和多行输出说明。代码说明图也需要标题、签名和有序说明，但不需要工作流执行模型。让作者直接组合内容，比为每种实体发布一套允许字段及排序规则更合适。

本决策替代 ADR-044 的私有发布边界，保留其 Surface、Flex、普通 Node 及有序内容的组合方式。Standard 提供外观和可定位的绘图区域；Graph 拥有 Relation，Kernel 拥有对象引用和锚点解析。源码解析、执行、自动路由、编辑器交互及 ClassBlock 等高层实体均不在此契约内。

## 作者契约

Standard、Standard Vanilla、Standard React 经各自的 `/block` 入口提供等价的组合能力。持久化输入为 JSON-safe 绘图内容；宿主简写不得改变下层语义。

| 构件                                                                                                                        | 行为                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Block、BlockHeader、BlockContent、BlockFooter、BlockSection                                                                 | 外框与开放区域。按 children 声明顺序排列，可缺省、重复或重排，不维护第二份分区顺序。允许直接包含合法绘图 child。                   |
| BlockTitle、BlockDescription                                                                                                | 普通文字角色；Header 可含前置图标和辅助内容。分类标签只是辅助绘图，不生成身份。                                                    |
| BlockField                                                                                                                  | 值必填，名称可选；省略名称时值从行首开始，不保留标签列或列间距；两侧只接受字符串或带 text 的稀疏 Node 文字配置，不接受绘图 child。 |
| BlockInputSection、BlockOutputSection、BlockLogicSection、BlockConstructorSection、BlockMethodSection、BlockPropertySection | 分区呈现预设，不是领域实体。可覆盖标题，放入标题行摘要、有序内容或二者。没有父类型、输入输出配对或执行语义限制。                   |

Field 复用 Grid 分数列按 columnRatio 分配扣除间距后的宽度；默认 [1, 1]，优先级为字段、直属分区、默认值。无外部宽度时按内容测量。列宽与文字 layout.maxTextWidth 互不替代，样式与文字角色默认逐项合并。

Header 以 `prefix` / `suffix` 接收主体前后的任意绘图，取代旧槽名。两者缺省不占位，默认与主体顶部对齐，使用 8px 圆角、无描边、14px 主题色文字和同色 12% 不透明度背景。Block 的 `color` 默认是蓝色 `#2563eb`，不改变正文或分区摘要。

例如 Webhook 依次组合 Header、含三个 Field 的配置区、带摘要的 Input、含两个无标签 Field 的 Transform Logic、含两个带标签 Field 的 Output。移动 Output 不改变其内容或身份。高层包可用同一公开入口封装更严格的实体，不得依赖私有结构。

## 显式引用与失败语义

Block 的 `id: 'a'` 引用外框；其中 Section 的 `id: 'b'` 允许外部通过 `{ id: 'b', anchor: 'right' }` 连接 **Section 自身边界**。不生成 `a.b`，不创建 BlockPort、端口表或隐藏代理节点。重排、移动或改标题不改变目标身份。未命名区域不会因其位置获得名字。

Field 的 in / out 是以整行左右边缘为基准的命名点，分别向外计入直属 Section 的左、右 padding，纵坐标来自 label / value 最终排版的首行槽中线；缺少 label 时二者使用 value。Block 根据 Grid 已有的单元格放置结果和文字度量计算两端，由带字段 id 的不可见矩形通过既有 shape provider 解析锚点。Core、Scope 和 Grid 不新增字段锚点或首行中线能力；不发布文本别名，不改变 left / right，也不按字号估算。

可见性、重名和缺失引用沿用普通 Scope / NodeTarget：需要对外连接的 Section 应使用可见作用域内唯一的 id，不置于隔离该 id 的 localNamespace 内。缺失目标不回退外框。布局与变换由既有编译链处理，不新增 Graph 语义。

## 持久化与编译

与 Collection 的 Array 一样，Standard 拥有 schema、definition、provider 和 pipeline。三个入口生成相同的嵌套 JSON：在 standard 命名空间下，block、blockHeader、blockContent、blockFooter、blockSection、blockField、blockTitle 和 blockDescription 各有独立的 type、schema 和注册键，不额外保存 role。父子关系由有序 children 或具名绘图槽表示。每个组件既可独立编译，也可与普通绘图按声明顺序混排。六个命名分区只设置 blockSection 的默认标题，不引入六种持久化类型。

保存作者指定的颜色、槽位、id 和子项，不保存视觉默认或布局产物。编译阶段沿 Block 结构传递主题色，遇到嵌套外框使用其自身配色；把结构降为 Surface、Flex、Grid 和 Node 后交由既有布局和引用机制处理。宿主只归一化子绘图、转交其运行时输入和收集 provider，不参与展开。验收覆盖 JSON 往返、三入口等价、独立角色、任意绘图槽、重排后的引用以及最终视觉。
