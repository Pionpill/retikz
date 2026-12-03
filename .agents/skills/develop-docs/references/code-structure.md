# 文档站代码结构规范

用于 `apps/docs` 代码结构整理、文件命名、React 目录边界和 barrel 约束。写正文 MDX 改用 `docs-write`；本文件只管代码与目录结构。

## 顶层职责

- `src/app/`：入口、路由、全局快捷键、App 装配、站点级 layout、header、全局面板容器；不放阅读模块业务状态。
- `src/modules/docs/`：文档阅读模块，包含 contents、data、DocLayout、MDX runtime、demo preview、docs 专属 store/lib/components。
- `src/components/shared/`：真正跨模块复用组件；docs-only 组件先放 `modules/docs/components/`。
- `src/store/`：全局状态（如 theme / layout）；模块状态放模块内。
- `src/lib/`：无 React、无业务模块依赖的底层工具。

## 场景文件与 React 目录

在一个功能场景目录内，优先使用稳定文件名表达职责（简单场景可单文件，职责增多后再拆）：

- `utils.ts` / `utils/`：纯函数 helper，不放 React 状态、副作用或 JSX。
- `types.ts`：导出类型、局部复杂类型与由 constants 派生的类型。
- `constants.ts`：稳定常量、const object enum、查表数据。
- `index.ts`：barrel，按可见性选择导出，不写业务逻辑。
- 一般不用 `xxx.xxx.ts` 双后缀命名；仅批量处理或约定解析规则时例外（如 `*.preview.tsx`、`*.data.ts`、`*.i18n.ts`）。

React 相关子目录按职责划分：

- `context/`：`useXxxContext.ts` / `useXxxContext`（provider context 常量可放同文件）。
- `store/`：zustand 状态，`useXxxStore.ts`。
- `hooks/`：业务钩子，`useXxx.ts` / `useXxx.tsx`。
- `components/`：场景内展示组件；确认跨模块复用后再上移到 `components/shared/`。
- `commands/`：由 UI 触发的浏览器命令或副作用 helper（如下载、复制、打开窗口），不放组件或状态。

## 导入与整理检查

- 场景内部可相邻导入或从本场景 barrel 导入；`components/`、`utils/`、`hooks/`、`context/`、`store/`、`commands/` 必须提供 `index.ts`，目录外只从 barrel 导入，不 deep import 私有子文件。
- 模块外消费走拥有者 barrel，遵循 [导入导出](../../standard-structure/references/imports.md)；不从 `components/shared` 转手 export docs-only 内容。
- 移动文件后同步更新 tests、scripts、MDX imports、glob key 与文档路径说明。
