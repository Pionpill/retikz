---
description: Standard 代码实体新增同属紫色系的 PackageBlock 与 ModuleBlock，表达包与模块边界、依赖、入口、子模块及导出契约
keywords: PackageBlock、ModuleBlock、Block、代码实体、Standard、子入口、模块边界
---

# ADR-047：PackageBlock 与 ModuleBlock 代码实体

- 状态：Accepted
- 决策日期：2026-12-06
- 关联：[ADR-046](./046-block-ownership.md) · [ADR-044](./044-block-composition.md)

## 背景与目标

`@retikz/standard/block` 已内置 5 个符号级代码实体，按主题色分为三组：

- 蓝 `#2563eb`：`TypeBlock` / `ObjectBlock`（类型契约与具体对象）
- 绿 `#15803d`：`ClassBlock` / `InstanceBlock`（类定义与实例状态）
- 橙 `#c2410c`：`FunctionBlock`（可调用逻辑）

在绘制包依赖关系、多子路径入口或包内子模块边界时，作者目前只能手工组合基础 `Block` / `BlockHeader` / `BlockSection` / `BlockField`。本决策在既有代码实体体系内补齐组织边界级实体对：`PackageBlock` 与 `ModuleBlock`。

## 决策

### 归属与公共边界

- 沿用 [ADR-046](./046-block-ownership.md)，由 `@retikz/standard/block` 统一持有 JSON Schema（`PackageBlockSchema`、`ModuleBlockSchema`）、IR 工厂（`createPackageBlock`、`createModuleBlock`）与 composite 展开逻辑，并纳入 `CodeEntitySchema` 与 `codeEntityContribution`。
- `@retikz/standard-vanilla/block` 对等暴露 `packageBlockAdapter`、`moduleBlockAdapter`、`packageBlock`、`moduleBlock`。
- `@retikz/standard-react/block` 对等暴露 `PackageBlock`、`ModuleBlock`。
- 不在基础 `Block` 上新增 `BlockExportsSection` 等预设分区薄封装；不支持在 `PackageBlock` / `ModuleBlock` 分区内嵌入任意绘图子项（保持纯 JSON 字段卡片，嵌套容器由 `Group` / `FlexLayout` 承担）。

### 主题色与语义区分

- `PackageBlock` 与 `ModuleBlock` 同属紫色系 `#7c3aed`（`violet-600`），与蓝/绿/橙组成四色分区，分别以 Header 后缀 `Package` 和 `Module` 区分粒度：
  - **`PackageBlock`**：表示完整发布包（如 `@retikz/core`、`@retikz/extension`）。
  - **`ModuleBlock`**：表示单个可导出子模块、包内独立文件夹或子入口（如 `ribbon/`、`@retikz/standard/block`），可在单独卡片中进一步展开其 `exports` 与内部组成。
- 两者不携带符号级泛型参数 `templates`；版本、层级等旁注复用基础 `Block` 的 `note`。

### 分区与字段契约

两实体复用基础 `Block` 外观字段及 `sectionOrder`、`sectionIds`、`sectionTitles`、`sectionFootnotes`、`sectionFieldDirections`、`hiddenSectionTitles`；所有分区均可选，空分区不占位。

- **`PackageBlock`**（`type: 'packageBlock'`），默认分区顺序：
  1. `dependencies`（`Dependencies`）：上游依赖包；当上游已画为独立卡片连线时可省略
  2. `entries`（`Entries`）：具体子路径入口 / 子入口模块（如 `.`、`./shape`、`./block`）
  3. `modules`（`Modules`）：单个可导出子模块（细节可另建 `ModuleBlock` 呈现其 `exports`）
  4. `exports`（`Exports`）：整个 package 的整体公开导出
- **`ModuleBlock`**（`type: 'moduleBlock'`），默认分区顺序：
  1. `imports`（`Imports`）：引入的外部包或同包其他模块
  2. `modules`（`Modules`）：下级子模块
  3. `exports`（`Exports`）：当前模块的公开导出（函数、类型、类、常量等）
  4. `internals`（`Internals`）：模块内部成员或关键私有实现

所有分区的行项统一使用同一结构：`string | { id?: string; name: string; value?: string; direction?: 'row' | 'column' }`。

- 传纯字符串或省略 `value` 时，展开为单列纯文本 `BlockField`（带 `id` 时保留可寻址性）。
- 同时提供 `name` 与 `value` 时，展开为两列 `BlockField`（`label: name`、`value`），支持行级 `direction` 覆盖分区 `sectionFieldDirections`。
- 带 `id` 的行项与 `sectionIds` 自动复用基础 `Block` 的首行 `anchor: 'in' / 'out'` 与分区 `left / right` 连线语义。

## 行为测试契约矩阵

| 场景                             | 预期行为                                                                                                                                                                                               | 覆盖层次                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| Direct IR / Vanilla / React 等价 | `createPackageBlock` / `packageBlock` / `<PackageBlock>` 与 `createModuleBlock` / `moduleBlock` / `<ModuleBlock>` 规范化产出一致 IR，编译产出一致 Scene，SVG 含 `#7c3aed` 及 `Package` / `Module` 后缀 | `standard` + `standard-vanilla` + `standard-react` |
| JSON 往返与严格校验              | 仅 `name` 的最小输入通过；拒绝 `templates`、跨实体分区键（如 `PackageBlock` 的 `imports`/`internals`、`ModuleBlock` 的 `dependencies`/`entries`）、重复 `sectionOrder` 与空 `name`                     | `standard` + `standard-react`                      |
| 分区顺序、空分区折叠与标题控制   | 空分区不渲染；`sectionOrder` 按序提前非空分区；`sectionTitles` / `sectionFootnotes` / `hiddenSectionTitles`（`boolean` 与数组）正交生效                                                                | `standard-react`                                   |
| 字段行项与连线锚点               | 字符串、仅 `name`（带 `id`）、`name + value`、`direction: 'column'` 正确展开；支持字段 `anchor: 'in' / 'out'` 与 `sectionIds` `left / right` 跨卡连线                                                  | `standard-react` + `standard-vanilla`              |
| 文档站预览与 Vanilla 源码导出    | `build-vanilla-preview.ts` 与 `ir-to-vanilla-code.ts` 正确转换 `packageBlock` / `moduleBlock` 且不退化                                                                                                 | `apps/docs`                                        |
