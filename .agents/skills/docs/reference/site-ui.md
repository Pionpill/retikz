# 文档站 UI 开发

用于修改站点组件、布局与交互本身。组件归属、目录调整与 barrel 边界见[代码结构](code-structure.md)。

## React 组件

- 涉及 React Compiler 配置或运行时 gating 时，按官方契约核对配置及 gating 函数的导入、布尔返回语义；此项由 LLM 自审，不依赖 Oxlint 自动覆盖。
- 组件使用 `FC<Props>`，Props 类型独立声明并导出，命名为 `XxxProps`。
- props 在函数体内解构，不在参数列表里展开复杂结构。
- 组件文件用 PascalCase；hook / store / context 文件按 `useXxx`、`useXxxStore`、`useXxxContext` 命名；其他非组件文件和目录用 kebab-case。
- 简单内部 helper 可留在同文件；被复用或承担独立职责时拆到 `utils.ts` / `types.ts` / `constants.ts`。
- JSDoc 保持短，只写职责或非显而易见的约束；不要写临时说明、历史原因或长篇原理。

## UI 组件

- 优先使用 `components/ui/*` 中 vendored shadcn 组件，不重复手写基础 button、dialog、popover、tooltip、dropdown、kbd 等控件。
- 不直接修改 `components/ui/*`；需要项目级语义或组合时，在 `components/shared/` 或具体模块内封装。
- Radix 组合：`sticky` 容器内的 `DropdownMenu` 设 `modal={false}`；与 `Tooltip` 组合时用 `<span className="inline-flex">` 隔离 `TooltipTrigger` 与 `DropdownMenuTrigger`；首焦为 Tooltip 按钮的 `DialogContent` 设 `onOpenAutoFocus={e => e.preventDefault()}`。
- 图标优先使用 `lucide-react`；品牌图标放 `components/icons/`。
- 条件 class 使用 `cn()`；不要手拼 class 字符串。
- Tailwind v4：入口 CSS 用 `@import 'tailwindcss';`，主题走 CSS-first（`@theme` / CSS variables / `@plugin`），不建 v3 风格 JS config；新 token 同步 `:root` 与 `.dark`。

## 导入与导出

- 跨 owner 消费走目标目录 barrel，不 deep import 到私有子文件。
- `index.ts` 按可见性选择全部或精选导出，遵循 [导入导出](../../standard/organization/imports-exports.md)；不向外转发纯内部复用成员。
- 尽量避免 import/export `as` 重命名；优先在定义源头给出准确命名。

## 验证

先用 Oxfmt 格式化本次文件，再对受影响源码执行 lint、类型检查及必要测试：

```bash
pnpm --filter @retikz/docs exec oxlint . --fix
pnpm --filter @retikz/docs exec tsc --noEmit
git diff --check
```

涉及可视布局、交互、响应式或 demo 渲染时，再用浏览器确认关键页面。
