# Kernel 无宿主整图基准

[Reconciler](../reconciler/benchmarks/scene)、[Vanilla](../vanilla/benchmarks/scene) 和 [React](../react/benchmarks/scene) 各自注册同名的三个入口。输入从本层已有的声明开始，终点都是公开会话发布的编译结果，不含 JSX 树构造、ReactDOM、SVG 或 Canvas 绘制。Core 有元素编译专项，但没有整图会话，不在这里模拟一个。

| 文件                         | 被测的一次操作                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `mount-full.bench.ts`        | 新建 full 会话，编译并取得首个结果                                                 |
| `mount-incremental.bench.ts` | 新建 incremental 会话，编译同一首屏并建立可更新状态                                |
| `update.bench.ts`            | 在已经挂载的 incremental 会话中，提交一次局部 batch 或整份声明 replace，取得新结果 |

首屏分别从 Reconciler IR、Vanilla IR、Vanilla Input 和预建 JSX 进入。更新的 **replace** 四个入口都有：Reconciler 收 IR，Vanilla 收 IR 或作者 Input，React 在计时内把 JSX 转换为 Input 再交给 Vanilla。**batch** 只在 Reconciler 和 Vanilla 注册，每行提交一个非空批次；React 的声明式更新不会自动推导 batch。replace 即使工作在增量会话中，仍会完整重建。

| [配方](./scenes.ts)（N 为主体数）    | 两种首屏 | [更新](./scene-edits.ts)                                           |
| ------------------------------------ | -------- | ------------------------------------------------------------------ |
| N 个具名矩形 Node                    | 同一张图 | 提交等值新 Node；改一个 Node 的填色                                |
| N 条绝对坐标、两步直线 Path          | 同一张图 | 移动一条 Path 的终点                                               |
| N 个具名 Node + N/10 条 ID 引用 Path | 同一张图 | 移动一个被引用节点并使连线跟随；插入节点和引用边；删除引用边和节点 |

四个[档位](./scene-scales.ts)：100、1,000 各预热 10 次、测 100 次；10,000 不预热、只测 10 次；100,000 不预热、只测 1 次，只报告单次耗时。后两档不追加分配采样。每个文件与包内专项单独可筛，例：

```sh
pnpm bench --workspace packages/kernel/reconciler benchmarks/scene/
pnpm bench --workspace packages/kernel/vanilla benchmarks/scene/
pnpm bench --workspace packages/kernel/react benchmarks/scene/
```

可逆编辑在同一会话中 A ↔ B。插、删分行：每个样本在计时外挂载 A 或 B，再只计一个方向；B 比基础规模多一个节点和一条边。构造输入、准备 batch、获取 scope 地址、断言和释放都在计时外。百级配方的[功能测试](../react/tests/benchmarks/scene-lifecycle.test.ts)独立全量编译 A/B，对照所有入口，无须运行性能采样。

对比包报告时，按 `scene/<操作>/<配方>/<N>/<编辑>/<入口>` 对齐前五段（单次档另带 `/single`）。用相同快照、环境和采样档比较；各入口是包含下层工作的累计耗时，两个独立 P50 的差不是某阶段耗时。
