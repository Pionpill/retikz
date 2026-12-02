---
name: docs-reference
description: Use when writing or reviewing Retikz public JSDoc, generating and translating API reference pages, or maintaining source-driven ZodSchema references.
---

# 公开 JSDoc、API 参考与 Schema 参考

公开契约以 `package.json` `exports` 可达声明、TypeScript / JSDoc 与公开 Zod Schema 为唯一真源（内部 `export` 不是公共 API）。只改包内 JSDoc 时无需加载 `docs-write`；修改参考页面或导航时先读 `docs-write`。

## 按需加载

| 当前工作                                  | 必读 reference                                                  |
| ----------------------------------------- | --------------------------------------------------------------- |
| 公开 JSDoc、默认值、泛型、示例与语义审查  | [公开 JSDoc 规范](references/jsdoc.md)                          |
| API 参考页结构、投影契约、生成与翻译      | [API 生成与页面契约](references/api-generation.md) + `jsdoc.md` |
| Schema 收录边界、`schema-registry` 与翻译 | [Schema 参考与 ZodSchema](references/schema.md)                 |

## 核心原则

- **统一收录**：所有模块的 API 与 Schema 统一收录于“API 参考 / API Reference”（独立页尾段 `reference`，不设阅读难度；嵌入页沿用所属页面难度，不设“相关属性”）。
- **字典式简洁**：独立 API 参考页是字典型文档，顶部仅用一句话说明收录范围与用法入口，不写长篇导语，也不设“延伸阅读”；`_includes/schemas.{zh,en}.mdx` 只放 Schema 条目，不夹带导语或 `<LinkedSections>`。
- **同源合并**：Schema 推导类型与对应 Schema 合为一个参考单元，用单层 `DocTabs` 切换属性、类型定义与 Schema；无对应项则独立说明，不造占位。
- **不手改生成物**：完整 API 由 `apps/docs/scripts/generate-api-references.ts` 生成，不手改 generated include，也不为展示新增公开导出或平行 Schema。
- **主动审阅产物**：脚本生成后必须复核契约完整性、可读性、类型展开与分组效果；发现真源缺口在授权范围内补齐并重跑，超出当前范围或需调整展示配置时记录建议交用户决策。
- **层级约定**：独立参考页按能力用途设 H2（如“行选择”，不直接用类型名），成员以源码原名作 H4（不进右侧 TOC）；嵌入非独立页时统一放 H2“API 参考”下，分组用正文标签，成员仍用 H4。API 与 Schema 源码链接直接挂在 H4 标题各自名称上，不保留独立摘要链接行。
