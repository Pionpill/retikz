# @retikz/standard 工作指南

全仓通用规则见根 [`AGENTS.md`](../../../AGENTS.md)，分组规则见 [`../AGENTS.md`](../AGENTS.md)。

## 包职责契约

- **解决的问题**：为作者与官方 Tier 2 包提供可按需导入、注册和复用的通用绘图能力，并让宿主无关的 Standard Tier 2 输入统一 lowering 为 Core IR
- **拥有的契约**：通用 Tier 2 composite schema / contract / pipeline、factory、任意 child Surface presentation
- **不拥有的能力**：Core IR / registry / compile 契约、renderer、React / Vanilla 生命周期、数据 / 图表 / 表格 / 图关系解析语义、领域 provenance / 交互意图、编辑状态
- **输入与输出**：接收 Standard 的 JSON-safe 输入和公开 Core options，输出公开 Core definition 或 Core IR contribution；不直接输出 DOM、SVG 或 Canvas
- **缺口流向**：通用机制缺口进入 Core / Math；React / Vanilla 接线进入对应 adapter；领域模型、领域输入解析、provenance 与交互进入其主责包；两个以上领域包复用的呈现 composite 进入 Standard；renderer 行为进入 Render

## 源码组织

- Standard 按能力家族组织：呈现复合能力以 `presentation/<capability>/` 为 owner
- 单一任意 `IRChild` 的 background / padding / border / corner radius / overflow 包装属于 `presentation/surface/`；不得扩张 Frame 或在 Chart / Table adapter 复制 Surface
- 呈现共享契约进入 `presentation/shared/`
- Legend 等需要排版的 composite 只消费 `@retikz/layout/compose`，不得复制 solver 或 deep import Layout 私有实现
- 各 family 的 shared 目录按职责使用 `schemas/`、`types/` 或语义子域；包内共享但不公开的子域可以有自己的 barrel，但不得进入向上公共 barrel
- 新能力仍需在 ADR 中确认 package metadata、release group、schema、definition / registry、lowering 和文档闭环
- package exports 为根入口与 `/shape`、`/presentation`、`/collection`；可选 Core provider 归 `@retikz/extension`，通过其根入口消费，不转手导出

- `/block` 持有基础卡片、具名字段、内置代码卡片和自定义代码卡片的 JSON、Definition 与 provider；不持有 Graph 的关系、规则或源码解析。
