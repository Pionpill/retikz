# 常规文档页面契约

- **完整覆盖源码能力**：文档必须完整覆盖对应源码公开入口（`exports`）的全部公开能力与关键行为分支，不得遗漏。写前先对照源码导出建立覆盖清单，确保每个公开能力在指南正文与 API 参考中都有明确归属与说明。
- **双语成对**：普通文档 `zh` / `en` 成对，`zh` 是写作真源，`en` 语义同步；公开签名、JSDoc、Schema 与默认值以源码为契约真源。
- **标题与路由**：H1 来自 frontmatter；`description` 脱离页面也能说明职责或入口；`contents`、`data`、`i18n` 三处与 URL 段严格对齐。
- **多入口平等**：不默认以 React 为主；共同语义以 IR / 共享契约为基础，正文代码用 `DocTabs` 切换实际支持的 React / Vanilla / IR 写法，可复制示例使用真实公开导入与最上层 Source IR（不展示内部 Canonical 或 lower 结果）。
- **功能节必配可操作 demo**：讲解可操作功能的每个小节就地提供 demo 与直接控制本节 API、效果可见的 controls（接入说明、纯概念、原理与参考清单除外；入门接入保留最小静态示例）。
- **上层包自洽**：Kernel 之外可独立安装的上层包以自身概念与入口自洽，不把 Kernel 作为读者前提；确需说明底层边界时用简短 `ComponentAlert` Tip 补充。
- **公共组件红线**：`<ComponentAlert>` 只通过 `title` 和 `description` 传值，不支持 children；`<ComponentProps>` 等多行 JSX 属性字符串禁止使用含真实空行的模板字面量，分段一律用带 `\n\n` 转义的普通字符串（避免 `oxfmt` 截断 JSX 块并破坏后续属性空格与缩进）；正文中长代码承接前文时用行尾 `// [!code ++]`，连续 demo 用 `diffFrom`；公式用 MDX MathJax；生态对照放 `<Comparison>`；行内代码含反引号（如模板字符串）时用双反引号包裹或改写表述，避免单反引号嵌套使 MDX 将 `${...}` 作为 JSX 表达式求值；不主动加第三方外链，`<ApiSourceLink>` 仅允许用于底层难度（`internals`）与无难度参考文档，站内用真实路由。
- **表格可读性**：正文约 800px，表格保持少列，长说明拆到正文，MDX 表格单元格中的任何竖线（含 union 与 `-\|` 等字面量）均须转义（`\|`）。

## 页型、难度与固定名称词典

先按读者任务选页型，再确定难度与 URL 尾段（目录位置和 API 数量不决定页型）：

| 阅读任务                                          | 固定难度  | 固定页名（zh / en）                         | URL 尾段                     |
| ------------------------------------------------- | --------- | ------------------------------------------- | ---------------------------- |
| 解决方案、包或组件家族总纲                        | beginner  | 分组对象名（不加 overview）                 | 分组根路径                   |
| 简介 / 快速开始                                   | beginner  | 简介 / Introduction；快速开始 / Quick start | `introduction` / `get-start` |
| 更新日志                                          | 不设      | 更新日志 / Changelog                        | `changelog`                  |
| 使用指南（基础 + 扩展）/ 专题用法（调用已有能力） | beginner  | 使用指南 / Usage；具体专题名                | `usage` / `<topic>`          |
| 基础概念 / 包职责设计理念                         | beginner  | 具体概念名                                  | `basic/*` / `design/*`       |
| 核心概念 / 抽象取舍设计理念                       | advanced  | 具体概念名                                  | `core/*` / `design/*`        |
| 自定义用法（定义并注册新能力）                    | advanced  | 自定义用法 / Custom usage；自定义 XX        | `custom` / `custom-<cap>`    |
| 实现原理 / 进阶底层专题                           | internals | 实现原理 / Implementation；具体专题名       | `mechanism` / `<topic>`      |
| API 参考（含 Schema）                             | 不设      | API 参考 / API Reference                    | `reference`                  |
| 分步教程                                          | beginner  | 具体案例名                                  | `<example-slug>`             |

- **命名约定**：sidebar `label` 与 frontmatter `title` 一致，不另加包名或中英括号，代码标识符不翻译；中文组件标题用 `组件名 · 中文名`（如 `Node · 节点`），非组件属性专题用 `属性名 · 中文名`（如 `label · 标签`）；所有 `id` 用英文小写 kebab-case。
- **固定 H2**：`安装与使用 / Installation and usage`（可安装包入口）、`接入方式 / Using this topic`（独立用法页或子路径入口页最小入口；与上级总纲共用同一根入口且无新增装配的子页省略）、`错误与限制 / Errors and limitations`、`相关属性 / Related props`（API/Schema/原理页及组件合页不设）、`章节内容 / Contents`（总纲直接子页）、`延伸阅读 / Further reading`（相关主题，统一用此标题，不与“章节内容”重复）。
