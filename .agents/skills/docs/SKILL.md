---
name: docs
description: Use for Retikz documentation writing, rewriting, restructuring and reader review; tutorials, demos, navigation, site UI and themes; public JSDoc, generated API and Schema references; and technical blog writing or export.
---

# 文档写作与维护

本技能指导 Retikz 文档从源码核对到写作、评审与修正，也提供文档站组件、主题及博客导出的使用规范。先按任务选入口，再按页型和用到的工具取用细则。

| 当前任务                       | 阅读顺序                                                                                                                                                       |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 新写、实质重写、重构或翻译页面 | [写作流程](flow/writing.md) → 下表对应页型 → [读者评审与修正](flow/review.md)                                                                                  |
| 审阅已有正文                   | [读者评审](flow/review.md)及对应页型                                                                                                                           |
| 只改公开 JSDoc                 | [声明注释](standard/jsdoc.md)；生成参考页才读 API 或 Schema 页型                                                                                               |
| 修改站点导航、组件或主题       | [导航](standard/navigation.md)、[站点 UI](reference/site-ui.md)、[代码结构](reference/code-structure.md)或[参考主题](reference/theme/index.md)，不套用正文流程 |
| 定稿博客转外站 Markdown / SVG  | [导出流程](flow/export.md)，不重新起草，不自动发布                                                                                                             |

## 按读者任务选页型

| 读者要做什么                         | 类别                                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 了解一个解决方案、开始使用、理解术语 | [分组总纲](category/overview.md)、[入口页](category/entry.md)、[概念](category/concept.md)         |
| 使用现有能力、定义扩展、跟做完整案例 | [用法](category/usage.md)、[自定义能力](category/extension.md)、[教程与展示](category/tutorial.md) |
| 理解实现或查阅公开契约               | [实现原理](category/mechanism.md)、[API 参考](category/api.md)、[Schema 参考](category/schema.md)  |
| 写领域专页或技术文章                 | [Chart、Extension 与 Composite 专页](category/domain-pages.md)、[博客](category/blog.md)           |

## 通用标准与参考

- 普通文档遵循[表达与可读性](standard/writing.md)、[页面与双语契约](standard/page-contract.md)和[验证标准](standard/validation.md)；站点改动先读[文档站指南](../../../apps/docs/AGENTS.md)。
- 页面里使用组件看 [MDX 组件](reference/mdx-components.md)，做交互示例看 [demo 与 controls](reference/demos-and-controls.md)，画机制图看 [Retikz 插图](figures/SKILL.md)。修改组件本身才看站点 UI 规范。
- 启用经用户确认的[多 Agent 阶段协同](../llm/collaboration.md)时，文档阶段固定由 Gemini 承担并按本技能与[独立读者评审](flow/review.md)执行；上游非 Gemini 实现方不再派同源 subagent 处理文档。
