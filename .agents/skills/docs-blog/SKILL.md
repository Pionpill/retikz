---
name: docs-blog
description: Use when planning, writing, translating, reviewing Retikz programmer-facing blog articles, or exporting finished blog MDX articles to external-platform Markdown and SVG assets.
---

# 博客写作与外站转换

面向熟悉 React / TypeScript 的程序员，写设计思考、工程复盘与版本演进；也可将已定稿的博客 MDX 转换为外站发布用的 Markdown 与独立 SVG。

## 按需加载

| 任务                          | 必读 reference                                |
| ----------------------------- | --------------------------------------------- |
| 规划、撰写、翻译或审阅博客    | [博客写作与元数据](references/writing.md)     |
| 定稿博客转外站 Markdown + SVG | [外站转换流程](references/export-external.md) |

## 与普通文档的差异

- 允许作者第一人称、主观判断、有依据的平实比较和第三方外链；不套用教程的固定 H2 模板。
- `zh` 必填，`en` 可选（缺失时站点自动回退 `zh`）；不声明阅读难度。
- Demo 与 Retikz 叙述图仍遵循 `docs-write` 的单文件 `<name>.tsx` + `<name>.i18n.ts` 与插图契约（不使用 `ZodSchema` 与 `ExamplePrompt`）。
- 默认按作者给定主线逐节协作；用户明确授权整篇起草或重写时连续完成。不编造作者经历或未经核实的历史；写作与转换本身均不授权发布。
