# 分层文件与符号命名

## 分层目录与文件

| Owner / 职责                   | 目录与文件名                                                        | 说明                                                                       |
| ------------------------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Source IR 契约                 | `schemas/<domain>.ts` 或 `schemas/<group>/<domain>.ts`              | 只放 schema 与其 `IRXxx` 类型                                              |
| 外部 unknown 输入              | `parse/<domain>/parse.ts` 或小型 `parse/<domain>.ts`                | `parseXxx()` 将 unknown、JSON、字符串或序列化 DSL 校验为 IR                |
| Vanilla API authoring          | `normalize/<domain>/normalize.ts`、owner-local `types.ts`           | `normalizeXxx()` 无 compile context 地把 `InputXxx` 转为 IR                |
| 纵向领域内部解析               | `resolve/<domain>/resolve.ts`、`types.ts`                           | `resolveXxx()` 消费 Source IR 与 context，产出 Canonical 或领域 Resolution |
| 扩展 contract                  | `contract/<capability>/types.ts`、`define.ts`、`index.ts`           | 只放 contract 类型与 `defineXxx()`                                         |
| 内置 provider 与 registry      | `providers/<capability>.ts` 或 `providers/<capability>/`            | 简单能力单文件组织内置项与注册；独立实现较多时按语义分目录                 |
| Compile / pipeline domain 阶段 | `compile/<domain>/lower.ts`、`layout.ts`、`emit.ts`                 | context 生命周期与调度留在 orchestration；领域解析回 `resolve/`            |
| Shared vocabulary              | `shared/<topic>/{constants,types,utils,index}.ts`                   | 小型 topic 使用单文件                                                      |
| React DSL                      | `kernel/{components,protocol,adapter,runtime}`、`sugar/`、`render/` | 公共组件文件使用 PascalCase，其余文件遵循通用形式                          |

不得为了套用本表而新建占位目录、泛化 `helpers.ts` 或纯转发 shim。

同一具体 composite 的 Definition、创建工厂与依赖 Provider 统一放在 owner 内的 `composite.ts`，删除对应的 `definition.ts`、`factory.ts`、`provider.ts`，不保留转发文件；仅有其中部分装配职责时也使用 `composite.ts`。此规则不适用于独立扩展契约、registry、数据准备、非 composite provider 或 adapter authoring 工厂。

## 内部职能目录与公共边界

- 目录前缀 `_` 仅用于职能划分，与符号是否对外导出无关：在同级目录代表平行具体能力、实体或公开子模块的目录中，承担公共支撑职能而非具体能力单元的目录统一使用 `_xxx`（如 `_shared`、`_layout`、`_chart`、`_diagram`、`_cell`、`_index`、`_authoring`、`_normalize`、`_runtime`）；导出面仅由各 facade barrel 与 `package.json` `exports` 决定，`_xxx` 路径本身不作为公开 subpath
- 轻量跨 owner 复用（稳定词汇、纯工具、公共 schema 片段或类型，不依赖同级功能模块或整合入口）在能力/实体列表中用 `<domain>/_shared/`，包级能力列表用 `src/_shared/`；专属逻辑留在对应 owner，具体依赖边界见分层规范的 shared reference
- 具有独立领域职责、拥有领域 schema / contract / resolve / pipeline 的基础子系统使用具体语义 owner `_<domain>`（如 `_chart`、`_diagram`、`_layout`、`_cell`、`_index`），放在实际消费方的最近共同领域下，不塞进 `_shared/`；禁止 `internal`、`_internal`、`common`、`_common`、`_utils`、`_helpers` 等泛化名称
- 纯分层或阶段目录（同级全部为架构层/阶段，如 `schemas/`、`contract/`、`providers/`、`resolve/`、`pipeline/`、`shared/`）保持无前缀 `shared/`；阶段目录和普通源码文件不加 `_`（不使用 `_xxx.ts`），领域目录内部也不重复添加前缀
- `_notes/`、`_scratch/`、`__snapshots__/` 等文档、临时产物和测试工具目录遵循各自规则，不作为源码目录命名依据

## 上下文、状态与运行时

- `<Domain><Stage>Context` 声明阶段所需的只读条件与能力，如 `NodeLayoutContext`、`PathEmitContext`；只读成员可包含显式受控操作，不表示回调无副作用
- `<Domain><Stage>State` 表示该计算维护的可变工作状态；`<Domain><Stage>Runtime` 仅在 context 与 state 确需共同传递时组合二者，生命周期由调用方管理
- 按实际职责省略不必要的领域或阶段部分；没有跨阶段共享状态时保留函数局部变量，不为每个领域配齐 Context / State / Runtime，不新增无区分价值的纯类型别名
- 共享能力按能力本身命名，领域上下文按需求组合；具体边界见 [pipeline / compile](../layers/pipeline-compile.md#原子阶段与驱动)

## 按语义阶段命名符号

按 [类型名称的组合](types.md#类型名称的组合)，resolve 与 compile / pipeline 阶段的数据类型遵循：**前缀表示数据处理阶段，主体及后缀表示数据是什么、用于什么**。阶段与用途独立组合，不把 `Layout`、`Style` 等用途词当作阶段。

| 阶段前缀       | 保证                                                                     |
| -------------- | ------------------------------------------------------------------------ |
| `MergedXxx`    | 已处理继承、reset 和覆盖，仍可保留简写、相对值与待解析的上下文值         |
| `CanonicalXxx` | 本领域所需的默认值、简写及值转换已完成，不要求嵌套的其他领域或布局也完成 |
| `CompiledXxx`  | 本领域编译计算已完成，不要求整个场景或其他领域编译完成                   |

- 主体及后缀使用领域与用途，如 `NodeLayout`、`NodeStyle`、`ScopeDefaults`；`MergedNodeLayout` 表示合并后的布局配置，`CompiledNodeLayout` 表示布局计算后的尺寸、位置等结果
- `Context`、`Options`、`Result`、`Resolution`、`Compilation` 表示结构角色，不作为阶段标记；已有具体含义的调度任务如 `PendingPathEmission` 保留业务命名
- 继承合并态使用 `Merged`，不再使用 `Effective`；其他合成操作按实际语义命名，不机械替换，如累计变换可用 `ComposedScopeTransform`
- 仅为真实存在且需要区分的数据形态命名，不为凑齐阶段新增类型；局部中间值优先类型推导，必要时用具体业务名与简短注释，不新增 `ColorResolved`、`Materialized` 等全仓阶段前缀

| 概念                            | 必须使用的名称                                                         | Owner                                                                                                                                                            |
| ------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 持久化 IR schema 与类型         | `XxxSchema`、`IRXxx`                                                   | `schemas/`；允许省略默认字段的 Source 用 `z.input`，解析结果用 `z.output` / `z.infer`                                                                            |
| 可复用 IR shape                 | `XxxBaseSchema`                                                        | `schemas/`；仅在实际复用或分阶段 refinement 时使用                                                                                                               |
| 具名输入契约                    | `InputXxx`                                                             | 由实际消费该输入的 owner 持有；Vanilla authoring 输入归 Vanilla API 包；只写 TypeScript                                                                          |
| 本领域的内部确定形态            | 通常使用 `CanonicalXxx`                                                | 纵向领域 `resolve/<domain>/types.ts`；没有 Zod schema，不持久化                                                                                                  |
| resolver 窄上下文               | `XxxResolveContext`                                                    | 纵向领域 `resolve/<domain>/types.ts`；由 pipeline / compile 按当前阶段提供                                                                                       |
| cascade / 继承后的有效值        | `MergedXxx`                                                            | 使用准确领域名，不得使用泛化的 `ResolvedXxx`                                                                                                                     |
| 携带附加解析信息的结果          | `XxxResolution`                                                        | 仅在同时需要 value、provider、provenance 或 diagnostics 时使用                                                                                                   |
| 扩展 contract 与作者输入        | `XxxDefinition`、`InputXxxDefinition`、`AnyXxxDefinition`、`defineXxx` | `contract/`；Definition 作者输入归 contract，不与 Vanilla authoring 输入混用                                                                                     |
| Const object enum 与取值 union  | 对象与类型同名 `Xxx`                                                   | 对象与派生类型在同一文件定义导出，均用单数 PascalCase，成员用 PascalCase，类型用 `ValueOf<typeof Xxx>`；不以 `Value` / `Enum` 后缀区分，不使用 TypeScript `enum` |
| 内置集合 / lookup               | `BUILTIN_XXXS`、`BUILTIN_XXX_DEFINITIONS_BY_<KEY>`                     | `providers/`；`<KEY>` 是实际 discriminator                                                                                                                       |
| Registry 合并 / 直接索引 helper | `resolveXxxRegistry`、`xxxDefinitionOf`                                | `providers/`；直接索引 helper 不处理领域 fallback 或上下文优先级                                                                                                 |
| 外部 parse                      | `parseXxx`                                                             | 只从 `unknown` 转为 `IRXxx`                                                                                                                                      |
| Vanilla authoring 组装          | `normalizeXxx`                                                         | 只在 Vanilla API 包中从 `InputXxx` 转为 `IRXxx`                                                                                                                  |
| Domain 数据结构确定化           | `resolveXxx`                                                           | 纵向领域中从 `IRXxx + XxxResolveContext` 产出 Canonical / Resolution；不得 parse unknown 或 emit primitive                                                       |
| 语义 lowering / 输出            | `lowerXxx`、`layoutXxx`、`emitXxx`、`collectXxx`                       | 遵循对应 compile 或 pipeline 阶段                                                                                                                                |

- 可扩展能力的内置 key 枚举及其同名取值类型使用 `BuiltinXxx`；开放 schema、类型与 Definition 不加此前缀，闭合枚举不因由库提供就加此前缀

顶层实体 discriminator 使用 `type`，内部 variant 使用 `kind`，命名 provider 使用 `name`。同一 discriminator 必须在 schema、contract、provider index、lookup、diagnostics 与 docs 中保持一致。

## 文件名形式

- 目录与非组件文件的语义部分使用 kebab-case；公共/支撑职能目录使用 `_xxx`（`_shared` / `_<domain>`）的条件见 [分层命名](files-and-stages.md)。源码名通常用一至两个语义词，只有确实区分独立概念时才用第三个；`.test` / `.demo` / `.data` / locale 后缀不计入词数
