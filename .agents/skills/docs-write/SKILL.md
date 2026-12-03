---
name: docs-write
description: Use when writing, rewriting, synchronizing, or reviewing Retikz documentation pages, demos, controls, Retikz figures, or docs navigation.
---

# 文档写作与维护

先读 `apps/docs/AGENTS.md`，以当前公开入口、实现与测试为事实真源（旧文案与 ADR 不代替当前行为）。站点 React/UI 代码改用 `develop-docs`；公开 JSDoc、API 生成与 Schema 参考改用 `docs-reference`；博客改用 `docs-blog`。

## 按需加载

只读当前任务涉及的 reference，不要全量加载：

| 当前任务涉及                                                                           | 必读 reference                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 总纲、入口（简介/快速开始/日志）、概念、自定义、教程/Showcase                          | [非用法类页型](references/pages-guide.md)               |
| 基础、专题、扩展用法，或小体量组件合页                                                 | [用法页与组件合页](references/pages-usage.md)           |
| Chart 类型页与图库、Extension 并列组件页、Standard Composite                           | [领域专项约定](references/pages-specialties.md)         |
| 组件实现原理、包/处理链原理、底层专题                                                  | [实现原理页](references/pages-mechanism.md)             |
| `DocTabs`/`DocSteps`、`ComponentProps`、`LinkedSections`、`ApiSourceLink`、`ApiValues` | [MDX 公共组件](references/mdx-components.md)            |
| `ComponentPreview`、`Controls`、视觉语义、尺寸测量、多文件渐进快照                     | [Demo 与 Controls](references/demos-and-controls.md)    |
| Retikz 叙述图、Flow 逻辑图、连续状态实例、Collection 数据结构图                        | [Retikz 插图与逻辑图](references/figures.md)            |
| 新建/移动页面、调整侧栏或路由                                                          | [导航与路由](references/navigation.md)                  |
| 实现后文档同步、静态/页面校验与评审                                                    | [同步、验证与评审](references/validation-and-review.md) |

## 写作风格与可读性

面向真实开发者写作，把“让人一口气读懂”放在第一位：

- **先问题后概念，先现象后机制**：开篇直接说明解决什么问题、能看到什么结果；不要用全知视角倒灌架构或术语。新概念首次出现就地用人话解释，必要时先举一个具体例子，不靠后文或源码链接兜底。
- **说人话，少官话**：直接写清“谁在什么时候做了什么、结果如何”，避免“该机制负责对 X 进行 Y 处理”“实现了 Z 能力”之类翻译腔；允许自然因果衔接，不用“首先/其次/此外”八股，也不要把正文压成术语清单。
- **正面直说**：直接说明概念、行为与适用条件；去掉重复前文或预设误解的“不能……”“不是……”式否定提醒，只保留真正影响正确使用的限制、失败条件与边界。
- **具体优先**：抽象机制优先结合已核实的项目实际调用说明触发条件、过程与可观察结果，明确区分生产实现、测试用例与假设示例。
- **简洁排版**：小节标题用简短主题词（按读者任务命名，不把条件或结论塞进标题）；步骤用列表，重复比较用表格，连续推理留段落；加粗标记内不要放全角括号（写成 `**Computation**（计算）`）。

## 核心契约

- **完整覆盖源码能力**：文档必须完整覆盖对应源码公开入口（`exports`）的全部公开能力与关键行为分支，不得遗漏。写前先对照源码导出建立覆盖清单，确保每个公开能力在指南正文与 API 参考中都有明确归属与说明。
- **双语成对**：普通文档 `zh` / `en` 成对，`zh` 是写作真源，`en` 语义同步；公开签名、JSDoc、Schema 与默认值以源码为契约真源。
- **标题与路由**：H1 来自 frontmatter；`description` 脱离页面也能说明职责或入口；`contents`、`data`、`i18n` 三处与 URL 段严格对齐。
- **多入口平等**：不默认以 React 为主；共同语义以 IR / 共享契约为基础，正文代码用 `DocTabs` 切换实际支持的 React / Vanilla / IR 写法，可复制示例使用真实公开导入与最上层 Source IR（不展示内部 Canonical 或 lower 结果）。
- **功能节必配可操作 demo**：讲解可操作功能的每个小节就地提供 demo 与直接控制本节 API、效果可见的 controls（接入说明、纯概念、原理与参考清单除外；入门接入保留最小静态示例）。
- **上层包自洽**：Kernel 之外可独立安装的上层包以自身概念与入口自洽，不把 Kernel 作为读者前提；确需说明底层边界时用简短 `ComponentAlert` Tip 补充。
- **公共组件红线**：`<ComponentAlert>` 只通过 `title` 和 `description` 传值，不支持 children；正文中长代码承接前文时用行尾 `// [!code ++]`，连续 demo 用 `diffFrom`；公式用 MDX MathJax；生态对照放 `<Comparison>`；不主动加第三方外链，项目文件用可点击 GitHub URL 或 `<ApiSourceLink>`，站内用真实路由。
- **表格可读性**：正文约 800px，表格保持少列，长说明拆到正文，MDX 表格中的 union 竖线须转义（`\|`）。

## 页型、难度与固定名称词典

先按读者任务选页型，再确定难度与 URL 尾段（目录位置和 API 数量不决定页型）：

| 阅读任务                             | 固定难度  | 固定页名（zh / en）                         | URL 尾段                     |
| ------------------------------------ | --------- | ------------------------------------------- | ---------------------------- |
| 解决方案、包或组件家族总纲           | beginner  | 分组对象名（不加 overview）                 | 分组根路径                   |
| 简介 / 快速开始                      | beginner  | 简介 / Introduction；快速开始 / Quick start | `introduction` / `get-start` |
| 更新日志                             | 不设      | 更新日志 / Changelog                        | `changelog`                  |
| 基础、专题、扩展用法（调用已有能力） | beginner  | 基础用法 / Basic usage；具体专题名          | `usage` / `<topic>`          |
| 基础概念 / 包职责设计理念            | beginner  | 具体概念名                                  | `basic/*` / `design/*`       |
| 核心概念 / 抽象取舍设计理念          | advanced  | 具体概念名                                  | `core/*` / `design/*`        |
| 自定义用法（定义并注册新能力）       | advanced  | 自定义用法 / Custom usage；自定义 XX        | `custom` / `custom-<cap>`    |
| 实现原理 / 进阶底层专题              | internals | 实现原理 / Implementation；具体专题名       | `mechanism` / `<topic>`      |
| API 参考（含 Schema）                | 不设      | API 参考 / API Reference                    | `reference`                  |
| 分步教程                             | beginner  | 具体案例名                                  | `<example-slug>`             |

- **命名约定**：sidebar `label` 与 frontmatter `title` 一致，不另加包名或中英括号，代码标识符不翻译；中文组件标题用 `组件名 · 中文名`（如 `Node · 节点`），非组件属性专题用 `属性名 · 中文名`（如 `label · 标签`）；所有 `id` 用英文小写 kebab-case。
- **固定 H2**：`安装与使用 / Installation and usage`（可安装包入口）、`接入方式 / Using this topic`（独立用法页或子路径入口页最小入口；与上级总纲共用同一根入口且无新增装配的子页省略）、`错误与限制 / Errors and limitations`、`相关属性 / Related props`（API/Schema/原理页及组件合页不设）、`章节内容 / Contents`（总纲直接子页）、`延伸阅读 / Further reading`（相关主题，统一用此标题，不与“章节内容”重复）。
- **验证收尾**：改完按 [同步、验证与评审](references/validation-and-review.md) 执行格式化、静态检查与页面核验；完整撰写或大范围重写完成后，默认使用 **Hydrogen** 执行一轮只读读者评审（按 `llm-roles` 的 Gemini 参考页 在获批范围内调度）。
