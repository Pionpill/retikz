# Kernel TODO

- TODO-具名图层视口合成: Vanilla 已按名称隔离各层的编译会话；剩余问题是同一视口的合成、命中和未变层的局部重绘，见 [ADR-087](./decisions/v0.5/087-independent-scene-layers.md)。
- TODO-有效属性变化影响: 由 Core 区分可复用布局结果与绘制计算，Reconciler 按依赖传播变化，不要求 Scene 按 layout / paint 分组，见 [ADR-065](./decisions/v0.5/065-compiled-layout-paint.md)。
- TODO-交互命中与语义定位: 为 React、Vanilla 与两个渲染后端设计无公开 id 的定位和事件分发，以 scope、子索引和快照版本区分同名或过期目标；同一声明的多个图元映射回同一节点，不暴露可变 WeaveNode。原规划排除 v0.5、v0.6。
- TODO-无界面交互契约: 按真实宿主场景评估命中结果、选择状态、事件载荷与来源信息；不引入编辑器 UI。
- TODO-跨框架运行时适配: 仅在 React / Vanilla 接口稳定且有维护者时评估 Vue 或 Svelte 宿主。
- TODO-渐进计算与调度: 结合真实大场景评估并发调度、时间切片、渐进物化和生成会话；与同步增量计算区分，见 [040](./decisions/v0.5/040-cooperative-concurrent-runtime.md)、[041](./decisions/v0.5/041-progressive-materialization.md)、[042](./decisions/v0.5/042-generation-session.md)。
- TODO-三维投影归属评估: 与 Viz 核对二维投影是否应由 Plot 或独立坐标域负责，仅评估点投影与按深度派生样式；不让 Core IR 或后端解释三维相机。
- TODO-跨后端图元重评: 位图、mesh、SDF 或效果图出现跨后端共同需求时，再评估 Scene 契约的可序列化表示和降级行为。
- TODO-路径求交与装饰: 据至少两个独立领域场景评估 Math 求交原语、motif 与现有沿线标记能力的缺口和归属；先验证扩展或语法糖，不为单个成品增加 Core 契约。
- TODO-运行机制文档验收: [渲染链路、增量更新、文字度量与组件组合](../../../apps/docs/src/modules/docs/contents/kernel/components/runtime-mechanics)均已有双语正文；收口尚未确认的读者反馈，不再按旧计划编写已退役的 Inspect 与空间句柄专题。
- TODO-动画系统重设计: 下个版本重新设计动画模型、轨道预设契约与跨后端播放机制
- TODO-自定义Scope包络: 评估是否将 ScopeBoundingShape 从闭合枚举扩展为支持自定义包络计算契约
