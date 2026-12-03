# 数据流与分层

先确定能力 owner，再选实际改动层。Source IR 是持久化契约；Vanilla Input 是 authoring 输入；Canonical 是领域内部确定形态。三者不建立平行 schema。

## 必须保持

- 领域包拥有 schema、resolve、lowering 与 Scene 语义；Vanilla 组装 Input → IR，React 等 adapter 调度 Vanilla，不绕开它新建 IR builder。
- schema 声明默认值；resolve 处理继承优先级、上下文 lookup 与默认应用时机；pipeline/compile 管理上下文及调度。
- 同一领域的 context、prepared 和阶段产物优先维护一份主类型；内部输入与返回值按需通过 `Pick` / `Omit` 及必填性工具派生。字段已有具名类型时按[类型引用规范](../naming/types.md#类型引用与参数形态)直接引用（如 `CompileOptions`，而非 `LayoutProps['compile']`），不因运行细节重复定义同构类型或为传参构造字段副本。保留字段的必填、可选与只读语义；具有独立语义的能力契约或不同生命周期的数据不强行合并。
- 依赖沿 shared → schemas → contract → providers → resolve → pipeline/compile，不反向导入。
- 命名读 [命名规范](../naming/SKILL.md)；公共 JSDoc 读 [JSDoc](../../docs/standard/jsdoc.md)。

## 按改动加载

| 场景                                     | 必读 reference                                    |
| ---------------------------------------- | ------------------------------------------------- |
| 包职责、层级迁移、parse 或信任边界       | [所有权与数据边界](../organization/boundaries.md) |
| 跨 owner 导入、barrel、公共导出          | [导入导出](../organization/imports-exports.md)    |
| shared 词汇、纯工具                      | [shared](shared.md)                               |
| Zod、Source IR、默认、refinement         | [schema](schema.md)                               |
| Definition、defineXxx、能力回调          | [contract](contract.md)                           |
| 内置 definition、registry 合并           | [providers](providers.md)                         |
| Canonical、继承、lookup、领域转换        | [resolve](resolve.md)                             |
| Vanilla Input 与 authoring shorthand     | [normalize](normalize.md)                         |
| lowering、layout、emit、context 生命周期 | [pipeline / compile](pipeline-compile.md)         |
| Tier 2 composite 设计、下层 surface 复用 | [Tier 2 复用](tier2-reuse.md)                     |
| React DSL 文件职责与依赖                 | [React DSL](react-dsl.md)                         |

跨层任务只加载实际涉及的层；不要因修改单个 schema 读取整套规范。公共能力变化仍须执行根 AGENTS 的设计、测试契约和文档同步要求。
