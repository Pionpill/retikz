# Kernel TODO

- TODO-具名图层独立更新: 评估同一视口内各层独立编译、合成和局部重绘，保留层序与配置覆盖语义，见 [ADR-087](./decisions/v0.5/087-independent-scene-layers.md)。
- TODO-有效属性变化影响: 由 Core 区分可复用布局结果与绘制计算，Reconciler 按依赖传播变化，不要求 Scene 按 layout / paint 分组，见 [ADR-065](./decisions/v0.5/065-compiled-layout-paint.md)。
- TODO-编译生命周期钩子: 评估宿主无关的一次准备与提交接口；区分编译提交和宿主最终采用，Vanilla 的领域扩展不接收已取消或回滚的通知。
- TODO-交互命中与语义定位: 为 React、Vanilla 与两个渲染后端设计无公开 id 的定位和事件分发，以 scope、子索引和快照版本区分同名或过期目标；同一声明的多个图元映射回同一节点，不暴露可变 WeaveNode。原规划排除 v0.5、v0.6。
- TODO-无界面交互契约: 按真实宿主场景评估命中结果、选择状态、事件载荷与来源信息；不引入编辑器 UI。
- TODO-跨框架运行时适配: 仅在 React / Vanilla 接口稳定且有维护者时评估 Vue 或 Svelte 宿主。
- TODO-渐进计算与调度: 结合真实大场景评估并发调度、时间切片、渐进物化和生成会话；与同步增量计算区分，见 [040](./decisions/v0.5/040-cooperative-concurrent-runtime.md)、[041](./decisions/v0.5/041-progressive-materialization.md)、[042](./decisions/v0.5/042-generation-session.md)。
- TODO-三维投影归属评估: 与 Viz 核对二维投影是否应由 Plot 或独立坐标域负责，仅评估点投影与按深度派生样式；不让 Core IR 或后端解释三维相机。
- TODO-跨后端图元重评: 位图、mesh、SDF 或效果图出现跨后端共同需求时，再评估 Scene 契约的可序列化表示和降级行为。
- TODO-路径求交与装饰: 据至少两个独立领域场景评估 Math 求交原语、motif 与现有沿线标记能力的缺口和归属；先验证扩展或语法糖，不为单个成品增加 Core 契约。
