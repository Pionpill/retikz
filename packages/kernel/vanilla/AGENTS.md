# @retikz/vanilla 工作指南

本文件只写 `@retikz/vanilla` 包内特有规则。全仓通用规则见根 [`AGENTS.md`](../../../AGENTS.md)，kernel 组规则见 [`../AGENTS.md`](../AGENTS.md)。

## 包职责契约

- **解决的问题**：向无 UI 框架、SSR / build-time 环境和全部框架包提供统一的 plain-data authoring 与 processing 基础
- **拥有的契约**：TypeScript-only `InputXxx`、Input-to-IR normalize、Tier 2 embed adapter / dependency contribution 接口、framework-neutral processing / session / readonly processing result、SSR 入口，以及 DOM 子入口的 mount / update / dispose / hydrate / animation 接线
- **不拥有的能力**：Core IR / Scene 语义、通用 compile 规则、SVG / Canvas emitter 算法、Tier 2 领域语法、框架组件或业务交互状态
- **输入与输出**：根入口接收已类型化 Input、Core IR、Scene 及 options，输出 Source IR、只读 processing result 与 SSR string；DOM 子入口输出稳定 SVG / Canvas view、hydration handle 与 animation controls
- **缺口流向**：新图形语义补 `@retikz/core`；后端执行补 `@retikz/render`；领域 authoring 进入对应 vanilla adapter；框架语法、生命周期与结果宿主接线留在对应框架包；只有无框架 authoring、processing 或 DOM materialization 才进入本包

## 分层

```text
normalize/ Input 类型、Input normalize、helper、Tier 2 embed contract
runtime/   单场景会话、输入准备、结果发布、SSR 与宿主共享类型
dom/       DOM mount、hydrate、view lifecycle
```

- `normalize` 是所有框架包的 authoring 真源：React 等框架包只构造 `InputXxx` 并调度此处公开 normalizer，不能直接拼装 Core IR 或复制 authoring shorthand 逻辑。
- `normalizeScene` 出口统一递归剥离 plain-object 中值为 `undefined` 的自身可枚举属性（无变更子树零分配保引用，数组内 `undefined`、稀疏数组、循环引用与非 plain 实例原样保留交下游校验）；Tier 2 adapter 不再各自重复实现 `undefined` 过滤。
- helper 只能构造或归一化既有 Core IR；不得新增平行字段语义。
- `runtime` 组合 Reconciler 与 Render，管理框架无关的会话与 SSR 接线。会话只向订阅者发布成功帧；图层栈须在所有层成功后才发布。领域结果回调由对应宿主交付，不由 Vanilla 分发。
- 预编译 Scene 直接进入输出，Scene → SVG / Canvas 算法保持在 `@retikz/render`。
- DOM 与 React 共享 `SceneViewOptions`，编译与协调器配置交给 `SceneRuntime`；`dom/` 默认透传调用方配置，不强行改写模式。纯编译和 SVG 序列化不接收 DOM 事件或 CSS 配置。
- 根入口导入与 SSR 调用必须安全；仅默认文字测量器可按需探测 Canvas 与读取默认字体，其余 DOM 访问只在 `dom/` 的 mount / hydrate 路径发生；框架包仅可在客户端 DOM 宿主接线中复用 `dom/` 的渲染目标能力，不得把 DOM 访问带入 SSR 路径。
- Tier 2 adapter 只同步消费就绪输入；数据等待与请求取消由发起方管理。adapter 把领域输入转成 Core IR contribution，不把领域 schema 或算法内置到 vanilla。
- Tier 2 adapter 的 Composite roots / providers 只收集后交给 Core provider graph resolver；Vanilla 不维护单 namespace maker 聚合、私有拓扑、dataset 冲突或 definition 去重语义。

## 验证

结构化改动后至少运行：

```bash
pnpm --filter @retikz/vanilla exec oxlint . --fix
pnpm --filter @retikz/vanilla exec tsc --noEmit
pnpm --filter @retikz/vanilla test:changed
```
