# 领域专项约定

仅在编写 Chart 类型页 / 图库、Extension 并列组件页或 Standard Composite 文档时读取对应小节。

## Chart 类型页（Scatter、Bubble 等组件合页）

以 `apps/docs/src/modules/docs/contents/viz/chart/points/scatter/index.zh.mdx` 为结构参考，契约以当前公开源码为准。Chart 简介、快速开始与家族总览走各自页型。

### 全篇约束

- 严格沿用 [小体量组件合页](pages-usage.md#小体量组件合页) 的 H2 顺序（无真实内容的可选节省略）。
- 说明配置时就近对应 React、Vanilla API 与 IR 的真实层级（例如 React `ScatterEncodings`、Vanilla `encodings`、IR `recipe.encodings`），不把 React 组件名当通用配置名。
- 手写用法与 API 表不设“默认值”或“必填”列；必要性、默认行为、继承与冲突写在说明列，类型展开为可读结构（不只写 `XxxProps['field']`）。
- 公共组件（如 `ChartData`、`ChartTitle`）可出现在完整示例，不在类型页重复讲解。
- 除接入方式的最简 demo 外，基础与扩展用法的功能 demo 均须提供 controls（只选强相关、变化可见的字段，条件字段用 `visibleWhen`）。

### 分节细则

1. **接入方式**：简短入口说明 → 无 controls、`hideCode` 的最简 demo → 四栏 `DocTabs`（`react-jsx` / `react-ir` / `vanilla-api` / `vanilla-ir`）。只保留必要数据、字段映射和运行配置，不加 `presentation`、标题、副标题、注释或来源；React + JSX 栏先给该 chart 专属子组件树（不含公共组件），再给完整 JSX。
2. **基础用法**：demo 不加 `presentation` / 标题 / 注释 / 来源，默认 `size="xl"`，不使用 `plotExtension`。按该类型实际拥有的能力设 H3：`xxx映射`、`xxx属性`、`xxx图元`。每节依次写：
   - **作用文字**：只说明该配置解决什么问题。
   - **三栏 `DocTabs` 片段**：`react-jsx`、`vanilla-api`、`direct-ir`（最后一栏中英文标签均为 `IR`），只写本节配置片段，与下方 demo 默认值一致。
   - **属性表**：`属性名 | 类型 | 说明`，区分字段驱动映射与固定属性。
   - **示例说明**：先解释数据与坐标含义，再用 `属性名：本例取值与效果` 列表说明配置，最后补读图结论或交互提示。
   - **示例 demo**：带 controls（默认收起），源码视图默认收起。
3. **扩展用法**：选 2–3 个真实复杂任务，按任务命名 H3；每节采用“用途说明 → 四列分组配置表（`分组 | 属性名 | 类型 | 说明`，分组用真实 IR 字段名如 `encodings` / `properties` / `marks` / `layout` / `guides` / `plotExtension`，同组仅首行填分组）→ demo 引导 → demo”。
4. **实现原理**：节首放选读 `ComponentAlert` Tip。首设固定 H3 `### 图形构建` / `### Chart construction`，用四列表 `分组 | @retikz/chart | @retikz/plot | 描述` 对照专属转换（分组依次为映射/属性/图元，同组后续行留空，只写实际存在的专属项），表后可附源码链接。再按需展开当前类型的特殊默认策略、计算或继承机制，配图文对照，不复述 Plot 通用机制。
5. **API 参考**：按 `xxx配置`、`xxx映射`、`xxx属性`、`xxx图元` 组织（只保留实际分组），每节交代三入口对应关系，复用同源 Schema（按 `XxxChartSchema` → `recipe` → `encodings` → `properties` → `mark` 核对；根 Schema 不递归展开公共嵌套 Schema；mark 收窄后的契约明确写出与 recipe 的真实差异）。

### Chart 家族总览图库

在家族总纲的“如何选择”表后，用 `<ComponentPreviews items={[...]} />` 展示直接子图表：`items` 按表格顺序填 `title`、子页 `url` 和从 `contents` 根开始的绝对 demo ID（如 `'/viz/chart/points/scatter/scatter-fertility-work'`）。直接复用子页基础用法 demo，不新建图库专用 demo；双语保持相同顺序与 demo ID。

## Extension 并列组件页

适用于 `@retikz/extension` 中多个并列内置组件、Definition 或预设共用一页（参考 `apps/docs/src/modules/docs/contents/library/extension/shape/index.zh.mdx`）：

1. 开篇一段话说明本页能力及可观察结果。
2. **`## 接入方式` / `## Using this topic`**：导入与装配说明 → 无 controls、`hideCode` 最小预览 → 实际支持的 `DocTabs`。
3. **每个并列能力单设 H2**（按功能命名，不套“例子”总节或压成 H3）：用途与区别 → 就地 controls `ComponentPreview` → 一组 `DocTabs`（API / Schema；无独立公开 Schema 时省略该 Tab）。API 栏用 H4 写参数类型或属性名 + 入口说明 + `字段 | 类型 | 说明` 表；Schema 栏用 H4 写 Schema 标识符 + `<ZodSchema>`。每节独立可读，不用“同上”。
4. **`## 延伸阅读` / `## Further reading`**（有相关主题时）。

## Standard Composite 核对清单

按阅读任务走对应的用法 / 自定义 / 原理 / 参考规则，额外核对三点：

- **三条入口路径**：React（props → Standard IR → Definition 局部贡献）、Vanilla（helper/adapter 是否与 React 复用同一 schema 与 lowering）、持久化 IR（discriminator、schema、factory 与运行时 Definition 注入，函数不进入 JSON）。
- **预览与转换器**：确认 `ComponentPreview` 已注册对应转换器并可正确派生 IR / Vanilla，controls 基线使用稳定 `canonicalValues`；未注册时如实报告，不在纯文档任务中顺带实现转换器。
- **原理与参考边界**：实现原理页只追踪 `Standard JSON IR → Definition → lowering → Core IR` 责任链及未注入 Definition 时的真实行为；默认值同时核对 schema default、factory parse 与 lowering 消费处。
