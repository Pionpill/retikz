# @retikz/foundation 工作指南

本文件只写 `@retikz/foundation` 包内特有规则。全仓通用规则见根 [`AGENTS.md`](../../../AGENTS.md)，kernel 组规则见 [`../AGENTS.md`](../AGENTS.md)。

## 包职责契约

- **解决的问题**：为 Kernel、Standard、Viz 与其它跨领域包提供无领域的原子类型工具、基础 Zod 校验、通用 JSON 契约、确定性标量值计算、typed non-empty string 不变量、JSON 数据快照、结构只读集合快照和可分类错误骨架
- **拥有的契约**：`ValueOf`、`AssertEqual`、`OpenString`、`WithRequiredProperties`、`NonEmptyReadonlyArray`、`JsonValue`、`JsonObject` 等无领域类型工具，既有断言与错误契约，六个无领域标量 schema、通用 JSON value / object schema、`createOpenStringSchema(values)`、静态 CSS 颜色解析与不透明 source-over 预合成、plain-data container 断言、`cloneAndFreezeJson` 深冻结快照与 `createReadonlyMap` 浅快照
- **不拥有的能力**：IR、领域对象 schema、IR / DSL parser、Theme mode 或主色链、geometry、Definition / registry、Diagnostic、renderer、host state、领域错误码或领域恢复语义
- **输入与输出**：基础 schema 把 unknown 校验为不变形的 string / number 或递归 JSON；颜色原子把静态 CSS 颜色解析为归一化 sRGB 或按归一化权重与不透明底色预合成为不透明十六进制颜色；JSON helper 输出脱离原输入的深冻结副本；集合契约把 entries 复制为不暴露写方法的浅快照；其余契约接收已收窄字符串或结构化错误基础字段，输出 `void` 或 Foundation 错误 class hierarchy；不创建图形数据
- **缺口流向**：对象结构、IR 与领域校验留在对应 owner；IR / compile 进入 Core；执行 identity / transaction / diagnostic 进入 Runtime；renderer 与领域 details 留在各自 owner

## 硬约束

通用 ID 分配属于 Foundation 的原子工具契约：输入字符串前缀，输出实例级递增字符串 ID；不拥有领域身份、跨实例唯一性或宿主状态

- 唯一允许的生产依赖是 `zod`；不得依赖其它外部运行时库、peer dependency 或 Retikz 上层包
- 只提供根入口；`./types`、`./assert`、`./error` 与其它 subpath 不属于公开 API
- `src/` 固定为 `types.ts`、`schema.ts`、`assert.ts`、`collections.ts`、`objects.ts`、`color.ts`、`trace.ts`、`error.ts`、`id.ts`、`json.ts`、`index.ts`；不得新增 `shared`、`utils`、`helpers` 或领域目录
- `id.ts` 只提供固定前缀与实例级递增序号的通用 ID 分配器，不使用全局状态；前缀命名域、实例身份与生命周期由调用方负责
- `index.ts` 按[导入导出规范](../../../.agents/skills/standard/organization/imports-exports.md)的可见性规则聚合 owner 文件，不写业务逻辑、包装或重命名
- `objects.ts` 承载无领域的按键选取、可枚举自身属性浅合并与有限深度比较；包含字符串和 symbol 键。比较只展开普通对象与数组，其他实例按引用比较；不处理领域继承、重置或默认值，不递归合并
- `types.ts` 只承载无领域、无运行时代码的 TypeScript 类型投影；递归 `JsonValue` 同时作为 Zod JSON schema 的输出类型，`JsonObject` 由对象 schema 推导，不得引入领域模型、运行时 helper 或重复上层 owner 语义
- `schema.ts` 只承载无领域 string / number 原子、Zod 原生递归 JSON value / object schema，以及唯一受限的 `createOpenStringSchema(values)`；除通用 JSON 契约外禁止对象、数组、coercion、transform、default、catch、参数化 range factory、颜色 schema、几何或领域 refinement
- 通用 JSON schema 直接使用 Zod 递归 JSON 能力；不得增加手写 walker、`parseJsonValue`、字段过滤、结构优化、克隆、冻结或第二次 schema 复核
- `createOpenStringSchema(values)` 只接受 const object enum，并组合已知 enum branch 与非空白开放字符串 branch；不得查询 registry、注入领域默认或收窄为闭合集合
- `color.ts` 只承载无需宿主环境即可确定的静态 CSS 颜色解析、归一化 sRGB 数据与不透明 source-over 预合成；不得读取 Theme、IR、renderer、DOM、CSSOM、系统色或领域主色链
- 静态颜色原子必须固定支持子集、sRGB 合成、通道舍入和小写不透明十六进制输出；`currentColor`、CSS variable、系统色及其它动态宿主颜色不得猜测或 fallback
- 颜色权重必须是 `[0, 1]` 有限数，预合成底色必须不透明；Foundation 只报告原子输入失败，调用方拥有字段路径和领域诊断
- 颜色原子失败统一使用 `RetikzFoundationErrorCode.Color`，details 标识失败输入角色和原始值；不得加入 Theme、IR 或领域路径
- `collections.ts` 只承载无领域的结构只读集合浅快照；不得深拷贝或冻结 entry value，也不得包含 registry、identity 或领域状态
- `z.number()` 已拒绝非有限数；不得增加无行为差异的 finite schema 或 `.finite()`
- `NonBlankStringSchema` 与 `assertNonEmptyString` 使用同一空白定义，均不 trim 或改写合法输入
- `assertNonEmptyString` 只接受 `string`，拒绝空串与全空白内容；未知值的收窄和 owner 错误语义由调用方负责
- `assertNonEmptyString` 与 `assertPositiveNumber` 可选接收 `() => RetikzError` 工厂；成功时不调用，失败时调用一次并原样抛出返回的错误，不提供时抛 `RetikzFoundationError`。Foundation 不读取或改写 owner 错误的 code、message、details 与 cause
- `cloneAndFreezeJson` 只处理 JSON-safe plain data，返回脱离原输入的深冻结副本；JSON 结构无效时抛出 `RetikzFoundationError`，调用方可在自己的错误边界转换错误类型
- `assertPlainDataContainers` 只校验 plain object / array 容器、属性描述符与循环引用，不读取 accessor，也不代替 owner schema 校验叶子值域
- `RetikzError` 只保留 code、message、details 与 own cause；不自动生成 JSON、Diagnostic 或全仓错误码

## 验证

结构化改动后至少运行：

```bash
pnpm --filter @retikz/foundation exec oxlint . --fix
pnpm --filter @retikz/foundation exec tsc --noEmit
pnpm --filter @retikz/foundation test:run
```

- `trace.ts` 只提供跨包共享的工作量记录与 sink 类型；阶段、结果词汇、发射、异常隔离与诊断归对应 owner，校验与聚合归观测工具
