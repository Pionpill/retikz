# @retikz/core 工作指南

本文件只写 `@retikz/core` 包内特有规则。全仓通用规则见根 [`AGENTS.md`](../../../AGENTS.md)，kernel 组规则见 [`../AGENTS.md`](../AGENTS.md)。

## 包职责契约

- **解决的问题**：为所有上层 DSL、Tier 2 能力和 renderer 提供后端中立、可序列化、可扩展的二维绘图表达与确定性编译
- **拥有的契约**：Core IR / Zod schema、Drawing definitions / registries、Composite dependency provider graph、纯 parser、IR / composite lowering、原子解析 / layout / emit 阶段及其产物、Composite 领域契约、Scene / Scope Theme selector、Core style definition / registry 与 shared colors、Scene / manifest 语义与绘图诊断
- **不拥有的能力**：完整编译入口、遍历与执行生命周期、跨次身份、增量缓存与输出事务、通用计算几何算法、SVG / Canvas 执行、React / Vanilla authoring Input 或 framework-neutral processing、数据处理与可视化语法、TeX 引擎或应用交互状态
- **输入与输出**：接收 Core IR 片段与阶段所需的窄能力上下文，返回解析、布局、几何或图元产物；完整 Scene 与 artifacts 由 Reconciler 组织；不直接输出 DOM、SVG 字符串或 Canvas 像素
- **缺口流向**：通用纯几何下沉 `@retikz/math`；后端实现进入 `@retikz/render`；完整与增量编译执行进入 `@retikz/reconciler`，authoring 接线上移 adapter；数据可视化与领域 theme token / preset / style definition 具体值进入对应 viz 能力域；可选公式集成进入 `@retikz/tex`

新增或改变图形能力前，先按 [`core-drawing-complete.md`](../_notes/architecture/core-drawing-complete.md) 确认 Drawing Complete 的能力面、主责 / 协作包和端到端闭环。

## 硬约束

- 不准 import `react` / `react-dom`；React 内容属于 `@retikz/react`。
- 不准依赖 DOM API（`document` / `window` / `canvas` / `HTMLElement` 等）；浏览器能力由 adapter 或 render 包注入。
- 运行时依赖只允许 `@retikz/foundation`、`@retikz/math` 与 `zod`；新增依赖必须先说明理由。
- 任何可能进入 IR 的数据都必须 JSON 可序列化，禁止函数、ref、closure、class 实例。
- 原子阶段保持确定性：相同输入与能力产生相同产物；禁止 `Math.random()`、`Date.now()`、module-level mutable state。
- Composite provider graph 只解析当前调用显式提供的 roots / providers；不得做动态 import、包发现、全局注册或 adapter 专用 conflict fallback。

## 目录分层

```text
shared/      无业务依赖的常量、类型、纯工具、跨层纯几何 helper
schemas/     Zod schema 与 IR 类型真源
contract/    第三方作者实现的 Definition、defineXxx、Scene 输出契约、能力无关 helper
providers/   内置 definition、BUILTIN_*、registry resolver
resolve/     Source IR 与当前 context 的默认、优先级、lookup 和值形态确定化，输出 Canonical / Resolution
compile/     原子 layout、lowering、emit 与共享阶段产物；不持有树遍历或工作区生命周期
animation-presets.ts  从配置创建或组合 IR 动画轨道
```

改这些层的依赖方向、文件职责或 define-registry 能力前，按根 AGENTS 的 [分层规范](../../../.agents/skills/standard/layers/SKILL.md) 加载对应层级 references。

`schemas/` 是统一 owner，其下目录仅按强相关语义分组；内部直接引用语义文件以保留递归装配的初始化顺序，外部 owner 经 `schemas/index.ts` 消费，包根入口单独裁剪公共导出。

## 几何与坐标

- 坐标系为 `[x, y]`，x 向右、y 向下，与 SVG / Canvas 一致；单位是 user units。
- 2D 形状的 `x, y` 表示几何中心，不表示边界角点；转换到 SVG 原生坐标只发生在 emit primitive 阶段。
- 极坐标可以进入 IR，但只在 Scene 编译阶段解析为笛卡尔；下游 renderer 和几何计算只看笛卡尔。
- 几何工具用纯函数 + plain data；函数集合可用 `const xxx = { ... }` 命名空间形态，不写 class。

## Scene 编译

- `ScenePrimitive` 是后端最大公约子集，避免 SVG-only 或 Canvas-only 特性泄漏进 core。
- `PathPrimitive.commands` 与 `GroupPrimitive.transforms` 必须是结构化数组，不输出 SVG `d` / `transform` 字符串。
- `circlePath` / `ellipsePath` 可在 IR 编译为结构化 `ellipseArc`；后端自行映射为原生 API。
- 文本在 Scene 编译完成时必须已有度量结果；度量函数通过 `CompileOptions.measureText` 注入，缺省走 fallback。
- Composite artifacts 的字段与坐标语义由领域包定义；Core 仅随最终输出收集，不提供通用空间索引或检查专用输出。

## Registry 与 Shape

- 扩展能力按 `contract/<能力>` + `providers/<能力>` 分层：contract 放 author-facing 类型和 define helper；providers 放内置实现和 registry 合并。
- 内置 definition 不享有特殊入口。有效表应由内置表与 options 自定义表合并，冲突通过 warning 或明确策略处理。
- 跨 namespace Composite 传递依赖按完整 `namespace + type` key 进入 Core provider graph；React / Vanilla 只收集 contribution，不各自实现拓扑、dataset 合并或 definition 去重。
- `node.shape` 在 IR 中永远是字符串名；`ShapeDefinition` 不进 IR，经 `CompileOptions.shapes` 注入。schema 只校验字符串形状，未注册名在 resolve 期处理。
- Shape 几何方法围绕外接 `Rect` 工作；`emit` 接轴对齐 rect，rotate 由外层 `GroupPrimitive` 统一施加。
- 改内置 shape 几何或 emit 时，优先跑 shape baseline snapshot 和相关 compile 测试。

## Scope 与命名

- `IRScope` 表示分组、局部 transform 与样式默认作用域；scope transform 在 compile pass 中下沉到 Scene `GroupPrimitive.transforms`。
- compile 使用 `NameStack` 做 id 查找：默认全局扁平；`localNamespace` 时隔离子 frame；`scope.id` 始终注册到父 frame，作为外部句柄。
- lookup 按 inside-out；同 frame 重复 id 发 warning 并 last-wins，跨 frame 同名是 shadowing。
- scope traversal、相对定位与 bbox synthetic layout 的阶段调度属于 compile；样式继承、`resetStyle` 和局部覆盖优先级由 resolve 结合当前 scope context 确定。改动前读相关代码与测试，不把规则复制到 renderer。

## Parse

- parser 必须是纯函数：input -> output，无副作用。
- parser 输出 IR 节点或 IR 片段，不输出 React props 或 adapter 私有结构。独立文本 / DSL grammar 可保留 parser 自有类型，但不得把它们命名为 `InputXxx` 或复用框架 authoring `IR*Input` 类型。
- 解析失败用 `RetikzCoreError` 与 `RetikzCoreErrorCode.Parse`，消息开头标明解析器名。

## 公开 API

- 只通过 `src/index.ts` 暴露公开 API；adapter 不 import core 内部子路径。
- 顶层 `src/index.ts` 只从 owner barrel 聚合；各级入口按可见性选择全部或精选导出，遵循根规范与 [分层规范](../../../.agents/skills/standard/layers/SKILL.md) 的导入导出规则。
- 新增或调整顶层导出前须逐项审查公开必要性、契约稳定性及消费方影响，并跑类型检查确认无同名 / 重复导出冲突；不将仅供 Core 内部复用的成员转为公共 API。

## 测试

- schema / IR 改动：按 [单元测试规范](../../../.agents/skills/test/feature/unit-tests.md) 复用或补齐自定义校验、组合及消费语义的测试，不机械复测 Zod 声明；按 [schema](../../../.agents/skills/standard/layers/schema.md) 同步描述、类型和 docs。
- compile / lowering 改动：补 compile 输出和边界输入测试。
- 几何 / shape / path 改动：补几何或 snapshot 回归，避免只靠视觉 demo。
