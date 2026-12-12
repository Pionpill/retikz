---
description: Layout 独立包及排版所有权迁移，覆盖 Flex、Grid、Overlay、组合与检查入口；不负责自动图布局
keywords: 'FlexLayout、GridLayout、OverlayLayout、LayoutItem、React 子项、排版、布局迁移'
---

# ADR-001：建立 Layout package family 并迁移排版布局

- 状态：Accepted（2026-08-09，人工确认）
- 决策日期：2026-08-09
- 关联：[alpha.1 roadmap](../../../roadmaps/layout/v0.1.md) · [Layout v0.1 roadmap](../../../roadmaps/layout/v0.1.md) · [Layout 布局库设计](../../../architecture/layout-library-design.md) · [Library 能力库设计](../../../architecture/library-design.md)

> 有关 Inspector 与 /inspect 入口的条款已由 [Kernel ADR-090](../../../../../kernel/_notes/decisions/v0.5/090-remove-inspect.md) 替代；Layout 领域产物保持独立。

> 现行入口：原 `@retikz/layout/compose` 的组合原语已并入包根入口，与作者 API 共用同一公开路径；以下保留原决策正文。

## 背景与目标

FlexLayout、GridLayout、OverlayLayout、LayoutItem、共享 Box 词汇、layout artifact、Inspector、React 与 Vanilla authoring 已形成从 schema、确定性求解、layout-aware compile、placement 到 inspection 的纵向闭环，不再只是 Standard 中的一组绘图 composite

本决策建立独立 Layout package family，把排版布局迁入正确 owner，并冻结 Layout、Standard、Core 与算法布局的边界。迁移只改变 package owner 与 canonical namespace，不重设计 Flex / Grid / Overlay 行为，不建立兼容 facade，也不吸收图算法

## 决策

### Package family 与依赖方向

建立三个 lockstep 包和独立 release group `layout`：

- `@retikz/layout`：宿主无关的 schema、Definition、factory、solver、composition、artifact 与 inspection
- `@retikz/layout-react`：React authoring、静态 capability contribution 与 runtime 接线
- `@retikz/layout-vanilla`：无框架 builder、adapter、SSR / mount authoring 与 runtime 接线

Library 只是能力域分组，不创建 `@retikz/library` 聚合包。Layout 只依赖 Core 及必要的 Math / Foundation，不依赖 Standard、Graph、Plot、Table、renderer 或 DOM

Standard、Graph、Plot、Table 与其它 Tier 2 按需直接依赖 Layout。Standard 可以组合 Layout 完成自身 composite，但不得 re-export Layout API、deep import 私有实现或复制 solver

### Canonical identity 与既有行为

FlexLayout、GridLayout 与 OverlayLayout 的 canonical identity 分别为 `layout.flexLayout`、`layout.gridLayout` 与 `layout.overlayLayout`。Direct IR、factory、React 与 Vanilla 构造同一 canonical input，并通过 Core `CompositeDefinition` registry 消费

Layout 不建立专用 solver registry 或 `defineLayout()` 扩展轴。三个内置布局是具有独立 schema 与确定性语义的闭合官方 composite；第三方布局继续定义普通 Core CompositeDefinition，并可组合 `/compose` 公共能力

迁移继承 Standard alpha.2 已冻结的输入、默认、求解、artifact 与失败语义：

| 能力                  | 被继承的决策                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Layout Profile        | [Standard ADR-006](../../standard/v0.1/006-layout-profile-core-gate.md)                                                                                      |
| Box 与 LayoutItem     | [Standard ADR-007](../../standard/v0.1/007-box-layout-item-vocabulary.md)                                                                                    |
| Flex / Grid / Overlay | [ADR-008](../../standard/v0.1/008-flex-layout.md) · [ADR-009](../../standard/v0.1/009-grid-layout.md) · [ADR-010](../../standard/v0.1/010-overlay-layout.md) |
| Artifact 与 adapter   | [Standard ADR-011](../../standard/v0.1/011-layout-artifacts-capabilities-adapters.md)                                                                        |
| Inspector             | [Standard ADR-012](../../standard/v0.1/012-layout-inspector.md)                                                                                              |

这些旧 ADR 的 Superseded 表示 owner 迁移；算法、几何和失败语义继续继承。Source 输入以当前稀疏契约为准：IR 使用 schema 的 input 类型，factory 与 adapter 保留作者省略字段，领域 resolve 复用 schema 默认补全 Canonical，LayoutItem key 可省略且不回写自动 key。旧文中的 Standard 路径、必填默认值和 adapter contribution 限制不再是当前公开契约；跨领域 provider contribution 复用 Core 通用装配机制

### 共享对齐与分布词汇

对齐与空间分布以 `@retikz/layout` 包根导出的三组同名常量、取值类型与 `Schema` 为准，取代 Standard ADR-007 至 ADR-010 中的旧命名（移除 `LayoutEdgeAlignment` 与 `LayoutEdgeAlignmentSchema`，原含基线的六值 `LayoutAlignment` 拆分为四值基础对齐与六值基线对齐）：

- `LayoutAlignment` / `LayoutAlignmentSchema`：四个基础值 `start`、`center`、`end`、`stretch`，用于子项在槽位内的对齐。`stretch` 请求子项填满可用槽位，子容器自身的固定尺寸与尺寸上下限仍然生效。
- `LayoutAlignmentWithBaseline` / `LayoutAlignmentWithBaselineSchema`：在基础四值上增加 `first-baseline` 与 `last-baseline`（共六值），用于支持基线的子项对齐轴；`FlexLayout` 的 `alignItems` / `alignSelf` 保持该六值类型，在 `column` / `column-reverse`（交叉轴为 `x`）下于 Schema 校验阶段拒绝基线值。
- `LayoutDistribution` / `LayoutDistributionSchema`：复用四个基础值并增加 `space-between`、`space-around`、`space-evenly`（共七值），用于分配剩余空间；其中 `stretch` 仅对正剩余空间生效，在 `FlexLayout.alignContent` 中均分给多条布局行，在 `GridLayout` 的 `justifyContent` / `alignContent` 中均分给无固定上限的可伸展轨道。`FlexLayout.justifyContent` 使用六值 `FlexMainDistribution` / `FlexMainDistributionSchema`，排除 `stretch`（主轴伸展由子项 `grow` 控制）。

外部 JSON 字符串、各字段可接受值域、默认值与求解算法保持不变。

### 公开入口

`@retikz/layout` 根入口面向直接作者，导出三类 Layout 的 schema、输入 / IR / artifact 类型、Definition、factory、LayoutItem、共享 Box 词汇与 artifact schema。根入口不静态加载 Inspector，也不暴露低层 composition helper

`@retikz/layout/compose` 面向 Standard、Graph 与其它 composite owner，提供稳定、无副作用、renderer-agnostic 的组合能力：

| 能力                 | 稳定边界                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| canonical compiler   | 编译已解析 Flex / Grid / Overlay，并复用同一 proposal、placement、replay、clip 与 artifact 主链 |
| child layout session | 构造 proposal、执行 required probe、measure、place 与 replay；handle 只在同次 compile 有效      |
| geometry / artifact  | spacing、slot、axis size、alignment、clip、rect 运算与 artifact 构造                            |
| reusable flow solver | compensated sum、Flex line metrics 与 paired-flow intrinsic / plan / translation                |

`/compose` 只暴露跨 owner 已验证复用的能力，不镜像内部目录，不导出单一调用点 helper、可变 registry、私有中间状态或跨 compile cache。所有输入保持只读，输出为 JSON 值或 compile-local opaque handle；非法尺寸、非有限数与跨坐标输入 fail-loud

直接调用 canonical compiler 不会隐式注册 Layout Definition。独立 Layout IR 作为 Scene child 时，宿主仍须显式提供对应 Definition；nested child 所需 Definition 也由同一 compile environment 提供

`@retikz/layout/inspect` 拥有 Flex / Grid / Overlay artifact 的 inspector definition、选择与输出组合；React / Vanilla 的 `/inspect` 子入口提供对应 authoring。三个根入口都不静态依赖 `@retikz/inspect`

## 行为、失败语义与兼容性

- 除 owner 与 namespace 外，迁移后的输入、默认、求解、placement、overflow / clip、artifact 几何、Scene 与 renderer 输出保持等价
- LayoutItem key 可省略；Layout 在 solver 前按容器内 source index 生成确定、唯一的有效 key，且不把自动 key 写回 Source IR。显式 key 继续保持容器局部稳定身份，重复显式 key 仍 fail-loud
- 空间不足但存在确定结果时保留真实 allocation、bounds、overflow 与 clip，不缩放 primitive 或删除 item
- Standard 三包的 Layout 导出、`@retikz/standard/layout`、旧 Inspector API 与 `standard.*Layout` identity 直接删除，不提供 alias、双注册或双 namespace
- Direct IR、React 与 Vanilla 进入同一稀疏 Source IR、Definition、领域 resolve、compile 和 artifact 主链；adapter 不复制 schema、solver、默认或诊断
- renderer 只消费 Core Scene，不增加 Layout 分支或布局回读

### React 子项与跨宿主等价性

React 通过 `FlexLayoutItem`、`GridLayoutItem`、`OverlayLayoutItem` 分别声明对应容器的直属子项。组件身份决定所属布局，Props 不接收 `kind`；三者分别提供对应布局的分配与放置属性。React 不再导出通用 `LayoutItem` 或 `LayoutItemProps`，不保留旧名别名

子项必须置于匹配的布局容器下，包括对应的 Inspect 容器；Fragment 和数组透明展开。独立使用、放入错误的布局容器、容器直接接收普通图元或子项包含多个可绘制内容时明确报错。`children` 的 JSX 子内容与 `ir` 二选一，每个子项承载一个内容；`itemKey` 仍映射到持久化 `key`，React 自身的 `key` 不作为布局身份，省略值保持稀疏

React adapter 由子项组件身份补充 `kind: 'flex' | 'grid' | 'overlay'`，继续经 Vanilla Input 进入现有 Source IR 与布局编译链。Vanilla / JSON IR 保留显式 `kind` 判别联合，不为 JSX 命名引入平行 schema 或改变求解语义。React 与 Vanilla 表达同一排版契约，但采用各自宿主自然的声明形式

## 结果与长期边界

Layout 三包已形成独立 owner 和 release group；Standard、Graph、Plot 与 Chart 只通过 Layout 公共入口消费布局能力

Layout 拥有排版 schema、solver、composition、artifact、inspection 与 adapter，不拥有 Core compile 协议、renderer、DOM 测量、Tree / Layered / Force、routing、GraphModel、编辑状态或跨 compile cache。新的布局种类和行为变化需要新的 Layout 决策
