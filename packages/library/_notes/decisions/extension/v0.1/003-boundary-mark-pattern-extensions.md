---
description: 为 @retikz/extension 补齐 Boundary、Mark 与 Pattern 三类官方可选 Core provider 契约、命名集合、参数约束与失败语义。
keywords: Extension、Boundary、Mark、Pattern、defineBoundary、defineMark、definePattern、provider、连接面、标记、图案
---

# ADR-003：Extension 补齐 Boundary、Mark 与 Pattern 扩展

- 状态：Accepted（2026-12-09）
- 决策日期：2026-12-09
- 关联：[ADR-023 Core 最小内置集合](../../standard/v0.1/023-core-minimal-builtins-and-standard-provider-entrypoints.md) · [ADR-032 Extension 包边界](../../standard/v0.1/032-extension-package-boundary.md) · [Drawing Complete](../../../../../kernel/_notes/architecture/core-drawing-complete.md)

## 背景与目标

`@retikz/core` 已为 8 类命名绘图能力与主题定义建立统一 `Definition`、registry 与 `CompileOptions` 注入机制。当前 `@retikz/extension` 已覆盖 `shape`、`arrow`、`clip`、`path`（`ribbon`）以及非注册表的 `animation` 效果工厂，但对 `boundary`、`mark` 与 `pattern` 仍为空白，调用方在绘制流程图端口吸附、几何/科学路径记号与出版级填充纹理时不得不反复手写自定义 provider。

本决策的目标是在不扩张 Core 最小内置集合、不修改 Core 公开 IR 契约的前提下，于 `@retikz/extension` 补齐三类通用、领域中立且与 Core 内置实现正交的官方可选 provider：

1. **Boundary**：补齐与视觉外观解耦的端口约束与外包络连接面。
2. **Mark**：补齐独立于端点箭头的路径沿线几何、科学与工程标记。
3. **Pattern**：补齐在 Core 正方形 tile 契约下与 `lines` / `grid` / `dots` 正交的经典平铺图案。

`ThemeDefinition` 的官方命名主题预设不在本次决策内，留待后续独立决策。

## 核心决策

### 1. 统一消费 Core 公开契约，从 `@retikz/extension` 根入口显式装配

三类能力全部基于 `@retikz/core` 既有的 `defineBoundary`、`defineMark`、`definePattern` 与 `CoreDependencyProvider` 实现，仅从 `@retikz/extension` 唯一根入口具名导出，不自动注册、不新增能力子路径，也不新增专用 React 或 Vanilla adapter。

React（`<Layout compile={{ boundaries, marks, patterns }}>`）、Vanilla（`compileToScene(input, { compile: { boundaries, marks, patterns } })`）与直接 JSON IR 共享同一套注册表注入与 IR 声明形态，行为保持完全等价。

### 2. 三类扩展各自遵循正交性与非冲突原则

- **Boundary 不复制已有视觉形状**：Core 的 `resolveNodeBoundary` 已允许把任意已注册 `Shape` 名称直接用作 `boundary`。Extension 的 `Boundary` 专注“连接行为与视觉外观分离”：即离散端口吸附（四向、水平/垂直双口、八向、多槽位）、带留白的独立包络（胶囊、圆角矩形、四向独立留白盒）与中心点连接。
- **Mark 严格避开全部内置与箭头名称**：Core 的 `resolveMarkRegistry` 会自动将已注册的 `arrows` 注册表并入 `markRegistry`，重名即在注册期失败。Extension 的 `Mark` 名称集合必须与 Core 内置 4 个 mark（`times`、`plus`、`check`、`star`）、Core 内置 6 个 arrow 以及 Extension 已有 9 个 arrow 严格互斥，确保 `extensionArrowDefinitions` 与 `extensionMarkDefinitions` 可安全同时注入。
- **Pattern 遵循 Core 正方形 tile 契约，不重复 Core 旋转可表达项**：Core 的 `PatternPaintSchema` 已提供 `rotation` 与 `lines` / `grid` / `dots`，可原生覆盖水平/垂直/斜线与斜交网格（对应 TikZ 旧 `patterns` 的各类直线与 `crosshatch`）。Extension 仅补充与之正交的几何平铺图案，所有 motif 均按 Core `CompiledPatternTile.size`（正方形重复周期）设计，不要求修改 Core Scene 资源结构。

### 3. 参数校验与失败语义统一

- **Boundary**：每个定义均声明严格 `paramsSchema`（`strictObject`），由 Core `resolveNodeBoundary` 在进入几何计算前统一校验；无效参数或产生非正半轴的 `gap` / 边距配置在编译期显式报错。
- **Mark**：Core `MarkDefinition` 不自带 `paramsSchema`，而是将 `context.params` 原样传入 `emit`。Extension 为所有带参 mark 导出对应的严格参数 Schema，并在 `emit` 入口校验；无参 mark 对 `context.params` 校验空严格对象，拒绝未知字段并抛出 `RetikzExtensionError`（`RetikzExtensionErrorCode.AuthoringInvalid`）。
- **Pattern**：复用 Core `PatternPaintSchema` 的既有字段（`size`、`radius`、`strokeWidth`、`color`、`background`、`fill`、`stroke`、`rotation`、虚线与线帽/连接、透明度与阴影等），不引入平行参数通道。

## 基础数据结构与公开契约

### 公共导出形态

每个新增能力族（`Xxx` 分别为 `Boundary`、`Mark`、`Pattern`）均从 `@retikz/extension` 根入口导出以下稳定成员：

```ts
export const BuiltinExtensionBoundaryName: Readonly<Record<string, string>>;
export type BuiltinExtensionBoundaryName = ValueOf<typeof BuiltinExtensionBoundaryName>;
export const extensionBoundaryDefinitions: ReadonlyArray<BoundaryDefinition>;
export const extensionBoundaryProviders: ReadonlyArray<CoreDependencyProvider>;

export const BuiltinExtensionMarkName: Readonly<Record<string, string>>;
export type BuiltinExtensionMarkName = ValueOf<typeof BuiltinExtensionMarkName>;
export const extensionMarkDefinitions: ReadonlyArray<MarkDefinition>;
export const extensionMarkProviders: ReadonlyArray<CoreDependencyProvider>;

export const BuiltinExtensionPatternName: Readonly<Record<string, string>>;
export type BuiltinExtensionPatternName = ValueOf<typeof BuiltinExtensionPatternName>;
export const extensionPatternDefinitions: ReadonlyArray<PatternDefinition>;
export const extensionPatternProviders: ReadonlyArray<CoreDependencyProvider>;
```

同时，每个单项按 `<name><Family>Definition` 与 `<name><Family>Provider` 导出（例如 `cardinalBoundaryDefinition` / `cardinalBoundaryProvider`、`oplusMarkDefinition` / `oplusMarkProvider`、`checkerboardPatternDefinition` / `checkerboardPatternProvider`）；带参数的 Boundary 与 Mark 同步导出 `<Name><Family>ParamsSchema` 与 `<Name><Family>Params`。

静态 `CoreDependencyProvider` 的 `key.capability` 分别使用 Core 的 `ProviderCapability.Boundary`、`ProviderCapability.Mark`、`ProviderCapability.Pattern`，`key.name` 与对应 `definition.name` 一致。

### 一、Boundary 扩展契约

`BuiltinExtensionBoundaryName` 包含 9 个连接面：

| 名称              | 导出 Definition                     | 参数契约（均严格拒绝未知字段）                                                                                                                                  | 几何与锚点语义                                                                                                                                                                          |
| ----------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cardinal`        | `cardinalBoundaryDefinition`        | `gap?: number`（有限数，默认 `0`）                                                                                                                              | 外接框双半轴各加 `gap`；射线交点吸附至 `top`/`right`/`bottom`/`left` 四向中点（`                                                                                                        | dx  | >=  | dy  | ` 时取水平向）；`resolveAnchor` 返回四向中点，其余标准方位交 Core 回退 |
| `horizontalPorts` | `horizontalPortsBoundaryDefinition` | `gap?: number`（默认 `0`）；`bias?: number`（`[-1, 1]`，默认 `0`）                                                                                              | 射线交点仅吸附左/右边界端口，纵坐标为 `y + (height / 2) * bias`（`dx < 0` 取左，其余取右）；`resolveAnchor` 对 `left`/`right` 返回带偏移端口                                            |
| `verticalPorts`   | `verticalPortsBoundaryDefinition`   | `gap?: number`（默认 `0`）；`bias?: number`（`[-1, 1]`，默认 `0`）                                                                                              | 射线交点仅吸附上/下边界端口，横坐标为 `x + (width / 2) * bias`（`dy < 0` 取上，其余取下）；`resolveAnchor` 对 `top`/`bottom` 返回带偏移端口                                             |
| `compass`         | `compassBoundaryDefinition`         | `gap?: number`（默认 `0`）                                                                                                                                      | 射线交点吸附至 8 个标准罗盘方位（每 45° 一扇区，含四角与四边中点）；`resolveAnchor` 返回对应 8 个方位点                                                                                 |
| `capsule`         | `capsuleBoundaryDefinition`         | `fit?: 'tight' \| 'bounds'`（默认 `'tight'`）；`gap?: number`（默认 `0`）                                                                                       | 沿长轴两端以半圆封口的跑道形连接面；`tight` 复用 `computeConnectionEnvelope('ellipse')` 外包络基线再按短轴半圆拟合，`bounds` 基于 `visualRect` 并加 `gap`；8 个标准方位均落在胶囊轮廓上 |
| `roundedRect`     | `roundedRectBoundaryDefinition`     | `radius?: number`（非负有限数，默认 `8`）；`gap?: number`（默认 `0`）                                                                                           | 带圆角的矩形连接面，实际圆角半径按 `min(radius, halfWidth, halfHeight)` 夹紧；射线求交与 8 个标准方位均落在真实圆角轮廓上                                                               |
| `sidePorts`       | `sidePortsBoundaryDefinition`       | `count?: number`（`1..16` 整数，默认 `3`）；`sides?: ReadonlyArray<'top' \| 'right' \| 'bottom' \| 'left'>`（非空不重复，默认四边）；`gap?: number`（默认 `0`） | 先在允许的 `sides` 上等距分布 `count` 个槽位（第 `i` 个位于 `(i + 1) / (count + 1)`），射线交点取与射线方向夹角最小的槽位；`resolveAnchor` 对允许边返回中点                             |
| `paddedRect`      | `paddedRectBoundaryDefinition`      | `top?: number`、`right?: number`、`bottom?: number`、`left?: number`（有限数，均默认 `0`）                                                                      | 对 `visualRect` 四边独立施加有符号边距（允许非对称偏移中心），再复用矩形连接与 8 方位锚点                                                                                               |
| `center`          | `centerBoundaryDefinition`          | `offsetX?: number`、`offsetY?: number`（有限数，均默认 `0`）                                                                                                    | 射线交点与所有标准方位锚点恒返回 `[rect.x + offsetX, rect.y + offsetY]`，不截断在视觉边缘                                                                                               |

上述所有通过 `gap` 或四向边距缩放矩形的 boundary，当结果 `width <= 0` 或 `height <= 0` 时抛出 `RetikzExtensionError`（`RetikzExtensionErrorCode.GeometryInvalid`），不静默钳制。

### 二、Mark 扩展契约

`BuiltinExtensionMarkName` 包含 14 个独立路径标记（全部位于 `baseSize = 10` 的局部坐标系，默认锚点为几何中心 `[5, 5]`）：

| 名称           | 导出 Definition              | 样式属性与参数契约                                                                                                                                                               | 图形与定位语义                                                                                                          |
| -------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `oplus`        | `oplusMarkDefinition`        | `hollow?: boolean`（默认 `true`）；参数 `filled?: boolean`（默认 `false`）                                                                                                       | 圆轮廓内含水平与垂直十字线（⊕）；`filled: true` 时底圆填充 `context.fill`、内十字以 `context.stroke` 绘制               |
| `otimes`       | `otimesMarkDefinition`       | `hollow?: boolean`（默认 `true`）；参数 `filled?: boolean`（默认 `false`）                                                                                                       | 圆轮廓内含 45° 交叉对角线（⊗）；填充语义同 `oplus`                                                                      |
| `asterisk`     | `asteriskMarkDefinition`     | `hollow: true`；参数 `rays?: 6 \| 8`（默认 `6`）                                                                                                                                 | 中心辐射的 6 线或 8 线米字星（`*`），纯描边                                                                             |
| `dash`         | `dashMarkDefinition`         | `hollow: true`；无参数（`strictObject({})`）                                                                                                                                     | 沿路径切向的水平短横线（`-`），与垂直 `bar` 互补                                                                        |
| `openStar`     | `openStarMarkDefinition`     | `hollow: true`；无参数（`strictObject({})`）                                                                                                                                     | 空心五角星轮廓，几何比例与 Core `star` 一致                                                                             |
| `ticks`        | `ticksMarkDefinition`        | `hollow: true`；参数 `count?: 1 \| 2 \| 3`（默认 `1`）；`angle?: number`（`[-60, 60]` 度，默认 `0`，相对路径法线的偏斜角）；`spacing?: number`（正有限数，默认 `2.5`，局部单位） | 沿路径分布的 1–3 条等长/位宽刻度线；`angle = 0` 为几何等边竖线（`\|` / `\|\|` / `\|\|\|`），非零角度表达总线斜杠（`/`） |
| `chevrons`     | `chevronsMarkDefinition`     | `hollow: true`；参数 `count?: 1 \| 2 \| 3`（默认 `2`）；`spacing?: number`（正有限数，默认 `2.8`，局部单位）                                                                     | 沿切向正向排列的 1–3 个开放折角（`>` / `>>` / `>>>`），用于几何平行线记号与流向标注                                     |
| `triangle`     | `triangleMarkDefinition`     | 实心；无参数（`strictObject({})`）                                                                                                                                               | 居中正三角形（顶点朝局部 `+x`），锚点在几何中心 `[5, 5]`                                                                |
| `openTriangle` | `openTriangleMarkDefinition` | `hollow: true`；无参数（`strictObject({})`）                                                                                                                                     | 空心居中正三角形，几何与 `triangle` 一致                                                                                |
| `pentagon`     | `pentagonMarkDefinition`     | 实心；无参数（`strictObject({})`）                                                                                                                                               | 居中正五边形                                                                                                            |
| `openPentagon` | `openPentagonMarkDefinition` | `hollow: true`；无参数（`strictObject({})`）                                                                                                                                     | 空心居中正五边形                                                                                                        |
| `halfCircle`   | `halfCircleMarkDefinition`   | 实心+描边；参数 `side?: 'top' \| 'bottom' \| 'left' \| 'right'`（默认 `'left'`）                                                                                                 | 完整圆轮廓中指定半侧以 `context.fill` 填充，另一半保持透明/空心                                                         |
| `bullseye`     | `bullseyeMarkDefinition`     | 实心+描边；无参数（`strictObject({})`）                                                                                                                                          | 外空心圆环 + 内实心圆点（半径比 `4.25 : 2`）                                                                            |
| `breakMark`    | `breakMarkDefinition`        | `hollow: true`；参数 `style?: 'wave' \| 'zigzag'`（默认 `'wave'`）                                                                                                               | 成对并列的双波浪或双折线断口符号，用于路径省略/坐标轴截断                                                               |

其中 `oplus` 与 `otimes` 均提供 `hollow: true` 作为默认外观基线；当 `params.filled === true` 时圆底面消费 `context.fill`，未显式指定填充时回退为 `context.stroke`。所有无参 mark 均使用 `strictObject({})` 校验 `context.params`。

### 三、Pattern 扩展契约

`BuiltinExtensionPatternName` 包含 9 个无缝正方形平铺图案（均响应 `context.background`、`context.color`、`context.fill`、`context.stroke`、`context.strokeWidth`、`context.radius`、`context.dashPattern`、`context.opacity`、`context.shadow`、`context.blendMode`、`context.round`）：

| 名称            | 导出 Definition                  | `defaultSize` | 最终 `tileSize` | Motif 几何与样式规则                                                                                                                                                         |
| --------------- | -------------------------------- | ------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `checkerboard`  | `checkerboardPatternDefinition`  | `8`           | `size * 2`      | `size` 为单个方格边长；在对角象限 `[0, 0]` 与 `[size, size]` 绘制两个 `size × size` 填充矩形（使用 `fill ?? color`）                                                         |
| `bricks`        | `bricksPatternDefinition`        | `8`           | `size * 2`      | `size` 为单层砖高（单砖宽高比 `2:1`）；绘制两道水平灰缝及错位垂直灰缝（使用 `stroke ?? color` 与 `strokeWidth ?? 1`）                                                        |
| `staggeredDots` | `staggeredDotsPatternDefinition` | `10`          | `size`          | 在 `(size/4, size/4)` 与 `(3*size/4, 3*size/4)` 放置两个圆点，形成 45° 错位点阵；半径取 `radius ?? size / 8`，填充 `fill ?? color`，支持可选描边                             |
| `stars`         | `starsPatternDefinition`         | `12`          | `size`          | 在单元中心 `(size/2, size/2)` 绘制居中五角星（外半径 `radius ?? size * 0.34`，内半径取外半径 `0.42` 倍），填充 `fill ?? color`                                               |
| `honeycomb`     | `honeycombPatternDefinition`     | `12`          | `size`          | 在正方形 `[0, size] × [0, size]` 内构造边界完全无缝衔接的两行错位六边形网格（采用有理纵横比以兼容 Core 正方形 tile 契约）；线条使用 `stroke ?? color` 与 `strokeWidth ?? 1`  |
| `waves`         | `wavesPatternDefinition`         | `12`          | `size`          | 跨 `[0, size]` 的单个完整周期平滑三次贝塞尔正弦波（波幅 `size * 0.22`，首尾切线连续无缝）；线条使用 `stroke ?? color` 与 `strokeWidth ?? 1`                                  |
| `chevron`       | `chevronPatternDefinition`       | `10`          | `size`          | 跨 `[0, size]` 的 V 形折线（`(0, 0.75s) → (0.5s, 0.25s) → (s, 0.75s)`），水平与垂直无缝平铺；使用 `stroke ?? color` 与 `strokeWidth ?? 1`                                    |
| `triangles`     | `trianglesPatternDefinition`     | `10`          | `size`          | 在 `[0, size] × [0, size]` 内由水平线与对称斜线组成无缝三角网格（有理 `1:1` 周期以兼容正方形 tile）；使用 `stroke ?? color` 与 `strokeWidth ?? 1`                            |
| `crosses`       | `crossesPatternDefinition`       | `10`          | `size`          | 在单元中心绘制居中 `+` 十字（臂长 `radius !== undefined ? radius * 2 : size * 0.45`），配合 `rotation: 45` 可直接表达 `×` 平铺；使用 `stroke ?? color` 与 `strokeWidth ?? 1` |

所有基于 `context.background` 的单元均在 `tileSize × tileSize` 底层优先输出背景矩形，与 Core 内置 `lines` / `grid` / `dots` 的行为保持一致。

## 用户可观察行为、默认值、失败语义与兼容性

- **显式按需装配**：仅导入 `@retikz/extension` 不会改变任何未传入对应 Definition 的图；支持单条按需导入（便于 tree-shaking）或整组数组（`extensionBoundaryDefinitions` / `extensionMarkDefinitions` / `extensionPatternDefinitions`）一次性注入。
- **跨能力并存**：`extensionArrowDefinitions` 与 `extensionMarkDefinitions` 的名称集合零重叠，可在同一张图中同时注册而不产生 `duplicate mark registration`。
- **失败语义**：
  - 未注册名称由 Core 注册表统一抛 `RetikzCoreError` 并列出已注册项。
  - Boundary 非法参数由 Core `resolveNodeBoundary` 通过 `paramsSchema` 报错并附带 `.boundary.params` IR 路径；合法参数但因负 `gap` / 负边距导致连接矩形非正宽高时，由 Extension 抛出 `RetikzExtensionError`（`GeometryInvalid`）。
  - Mark 非法 `params`（含未知字段、越界 `count`/`angle`、非法 `side`/`style`）由 Extension 抛出 `RetikzExtensionError`（`AuthoringInvalid`），错误消息包含 mark 名称与失败字段路径。
  - Pattern 复用 Core 对 `size`、`radius`、`strokeWidth` 与 `tileSize` 的有限正数校验，非法值在 Core 编译期 fail-loud。
- **确定性与渲染中立**：全部定义输出纯几何坐标或标准 `ScenePrimitive`（`path` / `rect` / `ellipse`），经 `round` 取整，不依赖 DOM、随机数或模块级可变状态，在 SVG 与 Canvas 后端行为一致。
- **兼容性**：本变更为纯新增公开导出，不修改或破坏 Core 及 Extension 既有 Definition、Schema 或默认行为；无任何旧名别名或兼容层。
