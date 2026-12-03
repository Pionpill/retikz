# schematic 内部文档

Graph 提供可独立绘制的关系语义；Diagram 在 Graph 上组合完整图示，负责布局、routing 与结果交付。两者分别维护发布组及 React / Vanilla 入口。Editor 不属于这两个包族。

## 目录

- [`architecture`](./architecture)：Schematic Graph / Diagram 的长期边界与完备性准入
- [`decisions`](./decisions)：各 family 的当期编号 ADR 放在 `v<major>.<minor>/`，版本路线图平铺在 `roadmaps/` 的对应 owner 下，长期决策平铺在 `settled/` 中
- `plans/`：与 ADR 相对路径镜像的 ignored implementation plan、测试契约、任务状态与评审记录；不 stage / commit

## 当前入口

- [`architecture/schematic-graph-complete.md`](./architecture/schematic-graph-complete.md)：可复用图式元素、Standard / Core 复用与 Graph 排除边界
- [Diagram 总路线](./roadmaps/diagram/v0.md)与 [v0.1 目标](./roadmaps/diagram/v0.1.md)
- [`roadmaps/graph/v0.md`](./roadmaps/graph/v0.md)：Graph v0 总路线
- [`roadmaps/graph/v0.1.md`](./roadmaps/graph/v0.1.md)：Graph v0.1 package family 路线
- [`decisions/_template.md`](./decisions/_template.md)：Schematic ADR 模板

ADR 在同一 family / 中版本内用三位递增编号；Accepted 表示设计接受，不代表实现或发布完成。Roadmap 不按预发布序号分配任务，具体实施证据在 ignored plan，发布按实际交付及依赖确定。

组内分工见 [Schematic 设计](./architecture/schematic-design.md)；跨组能力归属见[全仓能力边界](../../../notes/architecture/capability-design.md)。
