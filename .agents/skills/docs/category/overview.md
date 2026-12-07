# 分组总纲（解决方案 / 包 / 组件家族）

固定 `beginner`，占分组根路径（不另建 `overview` 子页）。目标是让读者**不打开子页也能讲清本组解决什么、成员怎样协作、从哪里开始**。

### 推荐结构

1. **开篇定位与包结构图**：`description` 与简短正文说明解决什么问题、适合谁、成员协作关系与边界；包/模块总览页紧跟首段配一张 `PackageBlock` / `ModuleBlock` 结构总览图（`mode="simple" type="code"`，参考 `library/extension/introduction/extension-package-overview.tsx`），展示入口、核心子模块与关键导出，左侧**仅画真实上游依赖包**（无上游 `@retikz/*` 依赖时不画左侧上游卡，不画下游消费包）。
2. **`## 职责一览` / `## Responsibilities at a glance`**：默认三列 `成员 / 职责 / 何时阅读`（首列按对象改为章节、组件或包）。横向对比用表格，底部卡片只做导航。
3. **整体认识**：用一个贯穿场景的示例或叙述图展示成员如何协作，图前点出观察重点，图后收束结论。
4. **`## 安装与使用` / `## Installation and usage`**（仅可独立安装的包入口）：核对真实 `package.json` exports 与 peerDependencies，用 `PackageManagerInstall` 放共享安装，宿主专属依赖放对应 `DocTab`；示例做到最小可观察结果即停。普通组件总纲不重复安装；已有完整快速开始时直接链接。
5. **选择与边界**：结合真实任务说明阅读起点与相邻组的职责边界。
6. **`## 章节内容` / `## Contents`**：末尾用 `LinkedSections` 按导航顺序（基础用法 → 专题 → 自定义 → 实现原理 → API 参考）列出直接子页。

- 跨 React / Vanilla / IR 的总纲用共享契约或 IR 层次描述成员，不以 React 组件代替，也不放 React 组件树。
- Chart 家族总览的图库展示见 [领域专项约定](domain-pages.md#chart-类型页scatterbubble-等组件合页)。
