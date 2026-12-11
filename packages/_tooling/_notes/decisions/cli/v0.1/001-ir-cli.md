---
description: 定义 Retikz JSON IR 的 Node 命令行入口、诊断与输出边界。
keywords: CLI、JSON IR、prepareDiagram、renderPng、receiptVersion
---

# 001 · IR 命令行宿主

将无头校验和导出从下游绘图助手移入 Retikz，使用户无需使用模型即可处理同一份 IR。包名为 `@retikz/cli`，命令名为 `retikz`。CLI 组合公开的 Kernel 能力，不决定绘图风格，也不扩展 schema。

`doctor` 报告实际后端；`schema [<package> [<name>]]` 返回受支持包目录、包内组件目录或指定组件的输入侧 schema；`validate <file|->` 解析并试编译；`render <file|-> -o <path>` 按扩展名输出 SVG 或 PNG。PNG 默认透明、DPR 为 1。原生后端不可用不影响 SVG。单次导出只编译一次。

`--json` 在 stdout 输出一条回执，包含 receiptVersion（1）、command、ok、errors、warnings、artifacts 和可选 data。诊断只有在能定位时才携带 JSON Pointer。失败返回非零退出码，不替换已有输出文件。技术 Skill 随包分发，以已安装版本的 schema 为准。

组件查询的属性视图由 CLI 从原包输入契约生成，不另存 schema。参照 kubectl explain 的字段导航，`--path` 使用作者字段名；`--depth` 从命中字段算起，默认 1，0 返回自包含完整契约。有限深度视图用于探索，不替代校验。目录查询不接受这两个选项。
