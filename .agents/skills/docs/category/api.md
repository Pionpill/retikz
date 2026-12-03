# API 生成与参考页契约

核对 `apps/docs/scripts/generate-api-references.ts` 与 `apps/docs/scripts/api-reference/` 下的配置，复用既有生成命令与英文翻译产物，不手改 generated include。

## 参考页合并结构

- **入口与 Props / Input 合并**：同一入口及其专属 Props / Input 类型合为一个参考单元（如 `ListItem / ListItemProps`、`list / InputList`），各自名称用 `<ApiSourceLink>` 链接源码，入口签名与类型定义同放一个代码块；若参数表仅重复已有签名和输入类型则省略参数表。共享或可独立使用的类型仍单独收录。
- **枚举与索引类型**：能唯一对应公开常量时用 `<ApiValues>` 显示常量名与取值提示（开放字符串保留可扩展语义）；字段表中的索引类型引用若存在简短等价公开类型（如 `Array<IRAnimationTrack>`），优先展示该类型而非机械保留 `InputEntity['animations']`。
- **分组与本地化**：只翻译能力分组名与说明文字；代码标识符、Schema 原名（保留 `Schema` 后缀）不翻译。配置参考在字段表前交代启用条件、默认值时机与省略值语义。

## 生成流程与投影契约

每次 API Reference 变更：

1. 先按 [公开 JSDoc 规范](../standard/jsdoc.md) 核对公开声明、字段、构造、方法与各重载的摘要、参数、泛型、返回值、异常与真实缺省（签名上的注释也须投影）。
2. 运行生成脚本，核对空白或 `—` 属于不适用、无默认还是注释/投影遗漏；缺真源说明先补 JSDoc。
3. 由 LLM 翻译新增中文读者说明并写回生成器英文翻译产物，审阅术语、代码标识符与 MDX 结构后重新生成英文 include（缺译阻断生成，不在浏览器运行时翻译）。
4. 独立复核展开/收起与分组是否便于查询；若建议调整展示配置，以 `符号 | 脚本结果 | 建议 | 理由与读者影响` 汇报用户决策后再改。

### 投影细节

- **标签映射**：`@description` → 主体说明；`@remarks` → 备注；`@default` / `@defaultValue` → 默认值列；`@param` / `@typeParam` → 参数与泛型行；`@returns` / `@throws` → 返回值与错误行；`@example` → 代码块；`@since` / `@deprecated` → 元数据；`@see` 不投影，`{@link}` 仅留文字。
- **Schema 推导对象**：`ZodInfer<typeof XxxSchema>` 的一级属性表以公开 Schema 为说明真源（英文取 `.describe()`，中文复用 Schema Reference 人工翻译，缺译阻断）；默认值只取 `.default()` 实际物化值（`.describe()` 里的文字描述不算 `.default()`）；直接重声明字段用自身 JSDoc。
- **单表规则**：每个 API 的「属性 / Members」页签只用一张表承载泛型（置前，标“泛型 / Type parameter”）、成员、参数（标“参数 / Parameter”）、返回值、错误与索引签名，无默认写 `—`。独立函数用 `类别 | 名称 | 类型或签名 | 说明`（同类别首行写类别）。
- **函数与构造函数重载**：不拆“重载 1 / 2”子标题；「类型定义」按源码顺序合并为一个代码块；表格中各重载逐行匹配，同名仅首行书写。构造函数签名只留参数列表；仅含构造或方法的表用 `成员 | 签名 | 说明`（省略默认值列）。
- **联合分支**：解析后全为对象、≤ 8 分支且总字段 ≤ 40 时，单层 `DocTabs` 并列「属性 · 分支名」与末尾「类型定义」。语义分支名写入 `apps/docs/scripts/api-reference/branch-labels.ts`（键 `包名#符号名`，按判别字段匹配，禁用“分支 1 / 2”）。不满足时走受限「展开类型 / Expanded type」（≤ 8 分支 / 40 行 / 500 字符，不含未解析工具类型/`import(...)`/`$Zod`）。
- **属性表分组**：字段 > 12 项且能按用途分出有意义的组时，在表格首列加「分组 / Group」（仅首行填组名）。分类由 LLM 审阅源码后写入 `apps/docs/scripts/api-reference/member-groups.ts`（`包名#符号名`），分组名限定为：`Main/主要`、`Input/输入`、`Output/输出`、`Data/数据`、`Geometry/几何`、`Layout/布局`、`Style/样式`、`Rendering/渲染`、`Callbacks/回调`、`Animation/动画`、`Runtime/运行时`、`Extensions/扩展`（`Main` 不作兜底）。
- **轻量 Props 包装**：顶层 `Omit` / `Pick` / 交叉组合直接字段 ≤ 3 而总字段 > 12 或超 500 字符时，默认页签改为「直接属性 / Direct members」，仅列新增字段并说明继承与移除项。

## API 与 Schema 参考页共同要求

以包 exports 可达声明、TypeScript / JSDoc 和公开 Zod Schema 为准，内部 export 不等于公共 API。

- **统一收录**：所有模块的 API 与 Schema 统一收录于“API 参考 / API Reference”（独立页尾段 `reference`，不设阅读难度；嵌入页沿用所属页面难度，不设“相关属性”）。
- **字典式简洁**：独立 API 参考页是字典型文档，顶部仅用一句话说明收录范围与用法入口，不写长篇导语，也不设“延伸阅读”；`_includes/schemas.{zh,en}.mdx` 只放 Schema 条目，不夹带导语或 `<LinkedSections>`。
- **同源合并**：Schema 推导类型与对应 Schema（如 `IRDataTransform` / `TransformSchema`）合为一个参考单元，用单层 `DocTabs` 并列「属性 / Members」、类型定义与 Schema，联合分支不嵌套；只渲染实际存在的页签，无对应项则独立说明，不造占位。
- **不手改生成物**：完整 API 由 `apps/docs/scripts/generate-api-references.ts` 生成，不手改 generated include，也不为展示新增公开导出或平行 Schema。
- **主动审阅产物**：脚本生成后必须复核契约完整性、可读性、类型展开与分组效果；发现真源缺口在授权范围内补齐并重跑，超出当前范围或需调整展示配置时记录建议交用户决策。
- **层级约定**：独立参考页按能力用途设 H2（如“行选择”，不直接用类型名），成员以源码原名作 H4（不进右侧 TOC）；嵌入非独立页时统一放 H2“API 参考”下，分组用正文标签，成员仍用 H4。API 与 Schema 源码链接直接挂在 H4 标题各自名称上，不保留独立摘要链接行。
