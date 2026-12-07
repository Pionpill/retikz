# 分层与所有权

## 包职能与数据边界

- 核心能力包（Core、Plot 等 domain owner）拥有 Source IR schema、domain resolver 的 `CanonicalXxx` 与 `IRXxx + XxxResolveContext -> CanonicalXxx / XxxResolution` 的 `resolveXxx`、registry 消费、lowering / compile 和 Scene 语义。不得维护框架通用 Input、DOM 或框架生命周期
- API 基础包（Vanilla、Plot Vanilla）拥有 TypeScript-only `InputXxx -> IRXxx` 的 `normalizeXxx`、共享 session / retained runtime 与 SSR 接线；不得重写 domain schema、resolve、lowering 或 Scene 语义
- 框架包（React、Plot React）把 JSX / props / lifecycle 调度为对应 Vanilla `InputXxx`；不得直接重建 Core / Plot IR builder、session 或 renderer 编排
- `normalizeXxx` 只存在于 Vanilla API 包并处理 `InputXxx -> IRXxx`；纵向领域包的 `resolveXxx` 消费 Source IR 与当前 context，统一产出 Canonical / Resolution。只有完全脱离领域且被多层复用的原子值转换才能进入 `shared`；`parseXxx` 只处理 `unknown` 边界

## 入口类型

- 有命名类型且存在统一承载入口时，把类型写在入口处（如 `defineXxx<TParams>({...})`、builder 泛型、类泛型或构造入口），不要在其上下文回调、成员或内部参数上重复声明同一类型。

## 类型信任与校验边界

- 内部调度按 TypeScript 类型契约设计，消费方通过明确的类型调用；不为纯 JavaScript 调度额外维护类型校验和错误分支，纯 JavaScript 调用由第三方自行负责校验
- JSON、持久化配置和其他类型不明确的数据，只在 parse / schema 边界完成一次 parse / 校验；Vanilla / adapter 的 `normalizeXxx` 只把已类型化的 `InputXxx` 组装为 Source IR，纵向领域 `resolveXxx` 再消费 context 唯一产出 Canonical / Resolution。进入内部实现后必须使用明确的数据类型，不以 `unknown` 或未收窄的宽联合继续传递
- 优先让 TypeScript 表达类型约束，避免重复的 `typeof`、对象结构检查和对应的 `throw`；约束只在最早具备完整信息的位置建立；仅当后续变换可能破坏保证时重新检查。不得在 normalize、resolve、lower 或 emit 重复 schema 已覆盖或明确 TypeScript 类型已保证的约束。已类型化标量断言（如 `string` / `number`）直接使用原生谓词，不绕道调用 Zod `.safeParse()`。只保留入口校验、schema 未覆盖且 TypeScript 无法表达的真实业务不变量或查找失败诊断

## 可变数据与快照边界

- 外部输入和回调返回值按所有权处理：若外部仍持有可写引用，而内部需要稳定快照，只在接收边界隔离需要保留的数据；已独占移交或不可变的数据直接复用。不因对象来自用户、函数调用或跨包传递就深拷贝
- 仅对外公开快照、防误改共享容器入参（`ReadonlyArray` / `ReadonlyMap` / `ReadonlySet`）及 COW 事务槽使用只读类型；单向内部上下文、阶段产物与可变运行时容器不机械包裹 `Readonly<...>`，禁止外层 `Readonly` 包裹内层可变容器。独占数据可直接修改，共享数据需要独立修改时只复制从根到改动处的容器，复用不变子树；向可写回调交付内部缓存时，不得泄露仍需隔离的可变引用
- `Readonly` 不提供运行时隔离，`Object.freeze` 只冻结当前层。仅在需要运行时只读保证且拥有对象时冻结相应层级，不冻结借用的用户对象，也不逐层重复冻结；禁止对仅作 `Map` / `WeakMap` 键的空令牌 `{}`、冻结后随即浅展开（`...obj`）的临时对象及纯内部中间产物调用 `Object.freeze`

## 依赖方向

允许依赖方向：

```text
shared <- schemas <- contract <- providers <- resolve <- pipeline/compile
shared/schemas <- parse
shared/schemas <- Vanilla normalize
```

右侧消费左侧；左侧不反向读取右侧。`parse/` 是 unknown、字符串或 DSL 入 Source IR 的纯函数旁路，只依赖 `shared` / `schemas`，输出 `IRXxx` 节点或片段；不得依赖 `compile`、`providers` 或运行时 registry。Vanilla API `normalize/` 只依赖公开 `shared` / `schemas`，把 `InputXxx` 组装为 `IRXxx`；不得定义领域 schema、Canonical 或 compile 规则。纵向领域 `resolve/<domain>/` 从 schema IR 类型派生 `CanonicalXxx`，定义窄 `XxxResolveContext`，并统一处理默认、优先级、lookup、领域值转换和补全后不变量；pipeline / compile 只创建 context、管理阶段顺序并调度 resolver。跨层复用的纯函数优先下沉到 `shared`，IR 契约回 `schemas`，Canonical 类型与逻辑回 domain `resolve/`，作者协议回 `contract`，内置实现回 `providers`，编排消费留在 `pipeline/compile`。

## 原子契约与组合

- `shared`、`schemas` 与 `contract` 向上导出的公共内容，优先按稳定语义提供可独立复用的原子契约；上层包负责组合，不为单一消费方把组合结果下沉成底层 bundle
- Canonical / normalized 结果及本层中间对象遵循根 AGENTS 的最小规范模型规则；缓存 key、索引、展示或适配投影等消费方派生信息不得倒灌回源模型或公共契约
- 原子边界按可观察语义、不变量和扩展边界划分，不把每个字段机械拆成独立公共 API
- 多个 Tier 2 反复从同一个大型底层 schema `pick` / `omit` 出相同字段子集时，先检查拥有该语义的下层是否缺少命名契约，再决定是否新增或复用原子 schema / type / contract
- Tier 2 自己的默认值、禁用字段、输入收窄和领域组合仍留在 Tier 2；不要为了消除一次 `pick` 把消费方专属限制错误下沉
- 原子契约必须继续复用同一 JSON / IR / registry / pipeline 真源，不得因组合便利复制一套平行词汇或消费路径

## 校验边界与互斥输入

- 已类型化输入的冲突优先在声明处排除：平级字段必须恰选一个时用 `RequireExactlyOne`；存在分支专属字段时用联合类型，将字段限定在对应分支。允许都不传时保留空分支。适配层保留约束，不用运行时优先级、告警或抛错代替类型约束。

## 调试与错误边界

- 仅用于开发调试的代码及其专属计算统一放入 `if (__DEV__)`；生产必需的校验、异常和用户诊断回调不得受此开关控制。Vite 入口接入共享 DEV 插件，仓库内 Node/tsx 源码入口预加载 `config/dev-runtime.mjs`；库产物保留环境判断，由消费方生产构建裁剪。业务源码不自行读取 `NODE_ENV` 或定义运行时 DEV 常量。
- `packages/**/src` 由 Retikz 主动创建的错误必须是 `RetikzError` 或其子类，自定义错误类统一命名为 `RetikzXxxError`；每个发布包一般只保留一个统一的 `Retikz<Package>Error`，通过 code、message、details 与 cause 区分失败。只有错误边界独立且调用方确实需要按 class 分支，或存在额外稳定结构字段时，才允许增加专用错误类型。生产源码不得创建原生 `Error`；第三方或用户回调异常在 Retikz API 边界包装为 owner 错误并原样保留为 `cause`，测试可用原生 `Error` 模拟外部失败。
- 无专属结构化 `details` 字段的包直接沿用 `RetikzError` / `RetikzErrorOptions` 的默认泛型，不为 `Readonly<Record<string, unknown>>` 定义空壳 `RetikzXxxErrorDetails` 别名；有专属 `details` 字段时复用 `RetikzErrorOptions<Code, Details>`。错误子类不重复声明或赋值父类 `RetikzError` 已处理的 `name`、`code`、`details`、`cause`。
