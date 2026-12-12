# MDX 公共组件速查

所有组件均已全局注册到 MDX，无需 import。

## `ComponentAlert`

只支持通过 `title` 与 `description` 传值，**不支持 children**：

```mdx
<ComponentAlert type="tip" title="标题" description="正文说明" />
```

需要链接等富文本时，可将 JSX 传入 `description={<>...</>}`。页面核验时确认标题与正文均正常渲染。

## `DocTabs` / `DocSteps`

用于同一任务的互斥替代方案（读者按需择一阅读，如 React / Vanilla / IR 入口对照），以及带代码或图示的分步演进操作。必读的多项独立规则应直接平铺（`###` 小节或 `DocSteps`），不要藏进 `DocTabs`。使用 `DocTabs > DocTab` 和 `DocSteps > DocStep`，不嵌套方案 Tab，不使用 `items[].content`。

- `DocTabs`：`defaultValue` 指定默认项，子元素为 `DocTab`（`value` 组内唯一、`label` 显示名）。
- `DocSteps`：子元素为 `DocStep`（`title` 步骤标题，不进入 TOC、不手写序号，全部展开）。凡逻辑较复杂、需要结合代码或流程图阅读且有明确前后步骤的内容，使用 `DocSteps` / `DocStep` 分步展开；常规简短条目仍用普通有序列表。
- **宿主联动**：仅含 `react`、`vanilla` 两项的 `DocTabs` 在同篇内联动并跟随全局“接入方式”初始化；其余分组按 `defaultValue` 独立运行。双语保持 `value` 一致，翻译 `label`、`title` 与正文。
- **用法页“接入方式”四栏规范**：同时支持 React / Vanilla 与原生 IR 时，依次放说明文字 → 无 controls 且 `hideCode` 的最小 `ComponentPreview` → 四栏 `DocTabs`：
  - `react-jsx`（React + JSX）、`react-ir`（React + IR）、`vanilla-api`（Vanilla API）、`vanilla-ir`（Vanilla + IR）
  - 仅单宿主或纯 TypeScript API 时只展示真实支持的入口；后续 `ComponentPreview` 已覆盖源码时，正文不再用 `DocTabs` 重复完整示例。
- **React 组件组合树**：在讲解 React 组合用法的章节或 React Tab 内，首次解释父子组件层级时可用简短 `text` 树（只列组件名，不把 props 当子节点）：
  ```text
  List
  ├── ListItem
  └── ListItem
      └── Map
  ```
- **步骤拆法**：基础结构为“导入内容”（只列本页关键导出）+ “接入渲染”（补齐辅助导入并到最终渲染结果）；替代写法标明“可选”。块级标签与 Markdown 之间留空行，直接写代码围栏（不要手写 HTML 段落或 `\n` 字符串）。

## `DocColumns` / `DocColumn`

用于 2–4 列无边框并排对照（`md` / `768px+` 显示竖向分割线，移动端 `< 768px` 自动切换单列横向分割线）：

````mdx
<DocColumns cols={3}>
<DocColumn title="IRNode" description="作者声明的稀疏输入">

```text showLineNumbers={false}
IRNode
├── id / aliasIds
└── ...
```

</DocColumn>
</DocColumns>
````

- `DocColumns`：`cols` 支持 `2 | 3 | 4`（默认 `2`），子元素为 `DocColumn`（`title` 标题、`description` 可选简短副标题，children 支持 Markdown 与无行号代码块 `showLineNumbers={false}`）。
- 块级标签与代码块之间留空行；各栏行数尽量齐平，仅放紧凑结构树或精炼要点，长正文或分步逻辑改用 `###` 小节或 `DocSteps`。

## `ComponentProps`（相关属性）

用于独立用法页与自定义页（位于错误/补充说明之后、延伸阅读之前），集中回查本页实际讲过的公开成员。API 参考、Schema 参考、实现原理页及小体量组件合页不设本节。

```mdx
<ComponentProps
  items={[
    {
      name: 'position',
      kind: 'property',
      type: '[number, number] | NodeReference',
      description: '节点中心坐标或相对参考位置。',
      defaultValue: '[0, 0]',
    },
  ]}
/>
```

- 字段：`name`、`kind`（`property` | `function` | `constant` | `type`）、`type`（真实公开类型，函数给完整签名，必要时展开别名/对象/union 分支）、`description`（MDX 字符串，非 ReactNode）、`required`（按公开契约填）、`defaultValue`（真实缺省）、`value`（常量实际值）。
- 多种输入形态保留在同一条目的 `description` 列表中，不把 union 分支拆成伪独立条目；枚举/常量列出本页涉及的取值及差异；节首链接完整 API 参考。

## `LinkedSections`

用于总纲的 `## 章节内容 / ## Contents`（直接子页）与收尾的 `## 延伸阅读 / ## Further reading`（相关主题，不重复底部上一页/下一页或父级入口）。正文单条链接仍用 Markdown。

```mdx
<LinkedSections
  items={[
    {
      title: '定位',
      description: '了解节点引用、相对位置与偏移',
      url: '/kernel/components/basic/position',
    },
  ]}
/>
```

- 单项导航也用 `LinkedSections`；无相关主题时省略整节。
- `title` 与目标页名对齐，`description` 说明阅读目的，`url` 用真实站内路由（可带锚点）；可跨模块链接。

## `PackageSkill`

用于在文档页按真实目录树缩进展示随包分发的 Agent Skill 文件，点击后在 Dialog 中渲染全文（不手抄 Skill 正文到 MDX）：

```mdx
<PackageSkill skill="retikz-core" />
```

- 注册位置：`apps/docs/src/modules/docs/components/mdx-content/package-skill/registry.ts`（在 `PACKAGE_SKILLS` 下通过 `?raw` 直接导入包内源文件，目录树与子文件夹折叠结构由条目相对 `id` 自动推导）。
- 视觉分工正交：**颜色由文件格式 `format` 决定**（`markdown` 蓝色、`json` 橙色）；**图标由文档角色 `kind` 决定**（`skill` → `BookMarked`、`manifest` → `BookText`、`reference` → `BookSearch`、`example` → `BookType`）。
- 元数据：`SKILL.md` 的标题与英文摘要优先解析自 frontmatter，全部条目均须提供双语 `description`（`zh` / `en`）；中文弹窗右上角固定提示 `skill 只维护英文`。
- Dialog 渲染：Markdown 经站内 MDX 管线渲染并拦截指向同 Skill 相对链接在弹窗内切换；JSON 去掉内嵌边框全幅高亮展示。

## 文中 API 与源码入口

- **关键公开函数 / API**：首次使用前说明用途，用代码块放声明或签名，用表说明入参、必填/默认与返回值；共享/继承 props 只用一行链接权威页，本页仅展开新增或重定义字段。
- **公开枚举值**：用 `<ApiValues name="PublicConstant" />` 引用 registry 中的真实常量，不在 MDX 手抄取值。
- **源码联动**：仅底层难度（`internals`）与无难度（参考文档：`reference` / `schema`）的文档允许使用 `<ApiSourceLink>`；基础（`beginner`）与进阶（`advanced`）文档不得使用。正文中提到源码函数、类型、Schema 或字段时，直接在行内标识符上使用 `<ApiSourceLink>`，保留反引号行内代码格式：
  ```mdx
  调用 <ApiSourceLink label="executeWeaveNode" path="packages/kernel/reconciler/src/weave/element/node/compile.ts" startLine={42}>`executeWeaveNode`</ApiSourceLink> 执行节点计算。
  ```
  - `path` 用仓库相对路径，`startLine` 指向真实声明或关键分支。
  - **禁止顶格开头与跨行**：`<ApiSourceLink>` 与 `<ApiValues>` 属于内联 JSX，不得放在段落首行或列表项最开头（前面加自然引导词，如“调用 …”“`**标题**`（…）”），且必须单行闭合；否则 Oxfmt 折行后会被 MDX 解析为块级换行（已由 `check:static` 静态拦截）。
  - `<SourceLinks>` 组件已移除，禁止在任何文档中使用或手写底部“源码入口”清单。
  - 内部成员仅作原理页实现锚点，不冒充公开 API。
