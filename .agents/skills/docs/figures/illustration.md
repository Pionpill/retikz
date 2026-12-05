# 几何与状态示意图（Kernel Illustration）

用于**几何原理、坐标空间变换、盒模型、文字基线、连接面裁剪、箭头收缩，以及同一对象的连续状态对比**。MDX 预览设 `type="illustration"`。

## 核心组件

- 直接使用 `@retikz/react` 基础原语（`Layout`、`Node`、`Coordinate`、`Draw`、`Scope`），并列对照或网格排列时配合 `@retikz/layout-react`（`FlexLayout` / `GridLayout`）。

## 几何与对照规范

- **辅助线与标注**：
  - 虚构的几何辅助线（尺寸标尺、基线、包络虚框、对齐线）用 `gray` dotted（`dashPattern={[1, 4]}` + `lineCap="round"`）；
  - 真实次要依赖或投影范围用 `dashed`，真实绘图主体保持实线。
- **连续状态与模式对比**：
  - 展示初态 → 关键中间态 → 终态，或左右模式对比（如局部偏移 vs 世界偏移、裁剪前 vs 裁剪后）时，保持同一对象的身份标识、配色与几何尺度完全一致，不缩放失真。
- **精准锚点连线**：优先用节点 `id` 与锚点（`top`/`right`/`center` 或边比例锚点），配合 `horizontalTo` / `verticalTo` / `|-` / `-|` 构图，避免硬编码易漂移的魔法坐标。
- **文本可读性**：标注数值与真实公式一致（如盒模型 `40 × 24` + `padding: 8` → `56 × 40`），确认中英文标注均不与线身或边框重叠。
