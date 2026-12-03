# Schema 参考与 `<ZodSchema>` 契约

维护 API 参考中的 Schema 页签、`schema-registry.ts` 或 `<ZodSchema>` 时读取。

- 注册表：`apps/docs/src/modules/docs/components/mdx-content/zod-schema/schema-registry.ts`
- 独立参考路径：`apps/docs/src/modules/docs/contents/<owner-path>/reference/index.{zh,en}.mdx`

## 组件收录边界

- 只收录用户编写 IR 的**公开输入 Schema**（`SceneSchema` 是用户输入根，保留）；排除解析态、Canonical、编译输出、运行时及内部组合辅助 Schema。
- 主 Schema 之外，只收录组件自有的直接子 Schema 及本页专属配置通道的输入 Schema；不因字段引用而递归展开整包。
- 共享的 geometry、style、entity、default 等 Schema 只在类型列保留源码原名（不加超链接），交给各自所属参考页说明。
- 复用公开入口导出的真实 Schema，不为文档新造专属 Schema、复制字段或深层导入内部文件。

## `<ZodSchema>` 使用与中文翻译

- `name` 必须在 `schema-registry.ts` 注册；schema 实例来自包根公开入口。
- 小节标题使用 Schema 原始标识符（保留 `Schema` 后缀）并用 `<ApiSourceLink>` 链接声明；只翻译说明，不翻译代码成员。
- 字段名、类型、必填与英文说明由 `<ZodSchema>` 从源码 `.describe()` 读取；**英文页只传 `name`，不重复传英文 `descriptions`**。
- **中文页必须传 `descriptions` 覆盖全部字段与匿名对象点路径**（如 `font.family`、`label.text`），不能只填顶层 `description` 或依赖英文 `.describe()` fallback。
- 枚举能唯一对应公开常量时复用 `<ApiValues>` 悬浮展示取值；无法确认时直接展示枚举值。

## 新增 Schema 步骤

1. 确认 Schema 从所属包根入口公开导出。
2. 在 `schema-registry.ts` 注册 `schema`、`label` 与真实 `url` / `anchor`。
3. 与推导类型配对时放入同层 `Schema` 页签；无配对类型时以 Schema 原名作 H4 独立展示（嵌入页收于 H2“API 参考”下）。中文补全全部字段与点路径翻译，英文只传 `name`。
4. 独立页同步 `data` 与 `i18n`。
5. 运行 docs `tsc --noEmit` 与 `check:static`，并在浏览器核对无 `Unknown schema`、无缺失翻译 warning、中文表格无残留英文 `.describe()`。

页面收录、分组和生成物规则见 [API 与 Schema 参考页共同要求](api.md#api-与-schema-参考页共同要求)。
