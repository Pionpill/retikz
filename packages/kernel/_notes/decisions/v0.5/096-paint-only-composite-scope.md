---
description: 所有元素可独立控制纯绘制和指针命中。纯绘制不参与布局测量、节点注册或领域结果发布，不成为路径寻址目标。
keywords: paintOnly、pointerEvents、createScope、CompositeCompileScopeProps、纯绘制、节点注册、路径寻址
---

# ADR-096：独立控制元素的纯绘制与指针命中

- 状态：Accepted（2026-12-07，人工确认修订稿并授权 Kernel 实施）
- 关联：[Layout 辅助框](../../../../library/_notes/decisions/layout/v0.1/002-layout-guides.md) · [Composite Scope 输出](./020-layout-aware-scope-output.md) · [退役 Inspect](./090-remove-inspect.md)

## 背景

Layout 已经求出了槽位和轨道的位置，画一条辅助线不应把线再注册为几何对象。编辑手柄也只需画在已知位置，却必须可以点击。两者对编译的需求相同，对命中的需求相反。

## 决策（修订，Accepted）

在可绘制与容器元素公共输入而非某个组件的输出上声明 `paintOnly?: true` 和 `pointerEvents?: 'none'`。Node、Path、Scope、Composite（含生成、绑定和重放的子项）共用同一条正常编译路径；不限定 provider 或路径装饰类型。Coordinate 无绘制与命中能力，不声明自身参与策略，仅在位于纯绘制祖先内时受上下文抑制发布。Scope 和 Composite 把策略作用于整个输出。省略保持现有行为，两者互不暗示。Vanilla / React 传递相同契约。

纯绘制允许消费已有内容，本身不允许成为布局或寻址的输入。画自身用到的文字尺寸、锚点、曲线、装饰、变换、剪裁或组件显式 probe 仍照常求值；只为其他元素而注册的名字、边界、布局贡献和领域产物不发布。子项绘制所需的局部几何不等于发布到外层；不提供私有命名空间作为替代。照常输出可命中的绘制身份、资源和诊断。单独禁用命中不影响上述任何计算。

淘汰上一版限定局部 stroke 的专用遍历；在既有注册、贡献和发射处控制必要工作，正常和纯绘制输入不分叉为两种编译器。不改变后端命中机制，不实施 Layout guide。
