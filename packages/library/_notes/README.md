# library 内部文档

Library 包含三个独立发布组：Extension 提供官方 Core provider，Standard 提供跨领域绘图组合，Layout 负责容器排版。

## 目录

- [`architecture`](./architecture)：Library、Extension、Standard 与 Layout 的长期边界与准入标准
- [`decisions`](./decisions)：各 family 的当期编号 ADR 放在 `v<major>.<minor>/`，版本路线图平铺在 `roadmaps/` 的对应 owner 下，长期决策平铺在 `settled/` 中

## 当前入口

- [`architecture/library-design.md`](./architecture/library-design.md)：Library 分组、Standard / Layout 能力轴与依赖方向
- [`architecture/standard-library-design.md`](./architecture/standard-library-design.md)：Standard 横向绘图拓展与 Layout 消费边界
- [`architecture/layout-library-design.md`](./architecture/layout-library-design.md)：Layout 排版模型、composition 与算法布局边界
- [Extension 决策](./decisions/extension/)：官方 provider 的能力边界
- [`roadmaps/layout/v0.md`](./roadmaps/layout/v0.md)：Layout v0 总路线
- [`roadmaps/layout/v0.1.md`](./roadmaps/layout/v0.1.md)：Layout v0.1 package family 路线
- [`decisions/layout/v0.1/001-layout-package-family.md`](./decisions/layout/v0.1/001-layout-package-family.md)：Layout owner 迁移 ADR
- [`roadmaps/standard/v0.md`](./roadmaps/standard/v0.md)：Standard v0 总路线
- [`roadmaps/standard/v0.1.md`](./roadmaps/standard/v0.1.md)：Standard v0.1 milestone 与能力边界
- [`decisions/standard/v0.1/014-generic-legend.md`](./decisions/standard/v0.1/014-generic-legend.md)：Plot / Table / 直接作者复用的通用 Legend ADR

roadmap 只管理中版本能力目标和依赖，不分配预发布批次任务；ADR 在同一 family / 中版本内用三位递增编号。Accepted 表示设计接受，不代表实现或发布完成。Standard 历史布局决策保留，当前 owner、namespace 与公开入口以 Layout ADR-001 及当前公开契约为准。

跨包能力边界以根 [`../../../notes/architecture/capability-design.md`](../../../notes/architecture/capability-design.md) 为准。

功能比较使用 [Kernel 功能比较 prompt](../../kernel/_notes/analysis/kernel-compare-analysis.md)，覆盖 Kernel 与 Library 两组。
