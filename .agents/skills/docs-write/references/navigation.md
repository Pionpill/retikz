# 导航、路由与侧栏

新建、移动页面或重构导航目录时读取。URL 段、`apps/docs/src/modules/docs/data/` 节点 `id` 与 `contents/` 目录段三者强耦合，必须同步维护。

## 导航单位与侧栏分区

区分顶层模块（`kernel`、`library`、`schematic`、`viz`）、解决方案、发布包与组件家族；React / Vanilla adapter 共用同一解决方案入口，不复制两套导航。

侧栏顶层固定顺序：

1. **顶部入口**：简介（`introduction`）、快速开始（`get-start`）、更新日志（`changelog`）直接平铺，不包折叠分组。概念较少时，设计理念等单篇可直接置于快速开始与更新日志之间。
2. **三类分区**（展示职责，不强制对应 URL 段）：
   - **概念 / Concepts**：基础概念 `basic`、核心概念 `core`、设计理念 `design`（无内容组隐藏）。
   - **组件 / Components**（或领域专用名）：主要可调用能力（按组件家族或图形语法阶段）。
   - **进阶 / Internals**：跨能力扩展、测量、编译、运行机制与底层诊断（每页难度仍按页型词典确定，不一律标 `internals`）。

- 组件局部的自定义、实现原理与 API 参考留在所属组件 owner 下，不移到远处进阶区。
- 分组根页直接承载总纲正文，不另建 `overview` 子页，也不重定向到首个 child；children 按 `基础用法 → 专题 → 自定义 → 实现原理 → API 参考` 排序，只建确有内容的页。
- 共享概念和完整 API / Schema 各保持唯一权威 owner，其他处链接或复用局部视图。

## 改路由与迁移清单

1. 先核对当前 `data`、`contents`、`i18n`、路由解析（`src/app/routes.tsx`）、文档加载与 manifest，列出旧路径 → 新路径映射，并确认目标嵌套深度受当前路由与静态检查支持。
2. 同步更新：正文目录、`data` `id` 与 `meta.pageType`（按真实阅读任务填写，不按目录猜）、双语 `i18n` 标签、站内 Markdown 链接、`LinkedSections`、模块快捷入口、schema registry、API 生成配置及脚本中的路径。
3. 直接删除旧路径，不留旧名别名、兼容重定向或双份正文；迁移范围外的页面只修复指向被迁移页的链接。
4. 用真实路由与 `pnpm --filter @retikz/docs run check:static`、`tsc --noEmit` 验证页面、锚点与 manifest 分类。
