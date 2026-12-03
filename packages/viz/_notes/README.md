# viz 内部文档

Viz 分为 Data、Plot、Chart 和 Table 四个发布组。Data 独立发版；其余三个包族各自与自己的 React / Vanilla 适配包同步版本。Chart 在 Plot 之上组合图表配方，不另建绘图语法。

## 目录

- [`architecture`](./architecture)：viz 能力域与 plot / chart / table 长期架构设计。
- [`decisions`](./decisions)：各 family 的当期编号 ADR 放在 `v<major>.<minor>/`，版本路线图平铺在 `roadmaps/` 的对应 owner 下，长期决策平铺在 `settled/` 中。
- [`theme`](./theme)：ThemeStyle 的 package owner 视觉映射；当前包含 Plot 指导。
- `plans/`：与 ADR 相对路径镜像的 ignored implementation plan、测试契约、任务状态与评审记录；不 stage / commit。
- [`analysis`](./analysis)：可复用的 Viz 功能比较方法与分析维度。

跨包长期架构原则仍放在根 [`../../../notes/architecture`](../../../notes/architecture)。

## 当前入口

- [`architecture/plot-design.md`](./architecture/plot-design.md)：plot grammar-of-graphics、Plot IR、lowering 管线设计。
- [Data 设计](./architecture/data-design.md)：数据模型、本地与外部执行边界。
- [`architecture/data-capability-complete.md`](./architecture/data-capability-complete.md)：data 能力完备与宿主边界。
- [`architecture/plot-visualization-complete.md`](./architecture/plot-visualization-complete.md)：plot 可视化完备检测设计。
- [`architecture/chart-design.md`](./architecture/chart-design.md)：chart 类型封装、隐式配方、Plot 混合与 lowering 总设计。
- [`architecture/chart-encapsulation-complete.md`](./architecture/chart-encapsulation-complete.md)：chart 封装闭环、能力复用与准入检测设计。
- [`architecture/table-visualization-complete.md`](./architecture/table-visualization-complete.md)：table 表格可视化完备检测设计。
- [`architecture/table-design.md`](./architecture/table-design.md)：table grammar、Table Algebra、约束布局与 lowering 总设计。
- [`theme/plot/neutral.md`](./theme/plot/neutral.md)：Neutral 在 Plot surface、Axis、Legend 与 palette 上的映射。
- [`theme/plot/academic.md`](./theme/plot/academic.md)：Academic 在 Plot surface、Axis、Legend 与 palette 上的映射。
- [`theme/plot/vibrant.md`](./theme/plot/vibrant.md)：Vibrant 在 Plot surface、Axis、Legend 与 palette 上的映射。
- [`theme/plot/clean.md`](./theme/plot/clean.md)：Clean 在 Plot surface、Axis、Legend 与 palette 上的映射。
- [`roadmaps/plot/v0.md`](./roadmaps/plot/v0.md)：plot v0 总路线。
- [Plot v0.2](./roadmaps/plot/v0.2.md)、[Data v0.2](./roadmaps/data/v0.2.md)：当前两个能力域的中版本目标。
- [`roadmaps/plot/v0.1.md`](./roadmaps/plot/v0.1.md)：plot v0.1 路线与 milestone 索引。
- [`roadmaps/table/v0.md`](./roadmaps/table/v0.md)：table v0 总路线。
- [`roadmaps/table/v0.1.md`](./roadmaps/table/v0.1.md)：table v0.1 路线与 milestone 索引。
- [`roadmaps/data/v0.md`](./roadmaps/data/v0.md)：data v0 总路线。
- [`roadmaps/chart/v0.1.md`](./roadmaps/chart/v0.1.md)：chart v0.1 路线与 Tier 3 `IRChart` 边界。
- [`decisions/_template.md`](./decisions/_template.md)：viz ADR 模板。
- [Viz 功能比较 prompt](analysis/viz-compare-analysis.md)：Data、Plot、Chart、Table 独立比较。

## 规则

- roadmap 汇总中版本重点能力目标，不分配预发布批次任务；ADR 按 family / 中版本三位递增编号，Accepted 仅代表设计接受，不代表实现或发布完成。
- ADR 从 Proposed 起只保留长期功能与架构契约；具体文件、私有逻辑、测试 case / 命令和 review 过程写入同构 `plans/` 镜像。
- plot / table 只消费 core 能力，不反向依赖 core 内部实现；需要通用底层能力时先补 kernel / core。
- 本目录不进入 npm 包；`@retikz/plot` 的 `package.json` 通过 `files` 白名单只发布 `dist/**/*`、`README.md`、`LICENSE` 和 `package.json`。
