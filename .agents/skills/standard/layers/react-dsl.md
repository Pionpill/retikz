# React DSL 组织

- 组件使用 `FC<Props>`，Props 类型独立声明并导出，在函数体内解构 props。
- React 包的目录归属见 [React 包指南](../../../../packages/kernel/react/AGENTS.md#目录职责)。
- 同一 Kernel 图元的声明、Props 和局部转换逻辑放在同一组件文件，简单图元直接放在 `components/`，相关图元和标签按家族目录汇总；图元 adapter 不负责场景遍历、事件注册或渲染。
- 图元 adapter 构造 Vanilla `InputXxx` 时省略未传可选字段，不写入显式 `{ prop: undefined }` 击穿下游 `'prop' in input` 快路径。
- 容器负责场景树遍历与分派，将必要的父级信息显式传给图元 adapter。Sugar 返回基础 JSX，不为没有转换职责的组件创建 adapter。

## 适配边界

- React 包只做框架适配，不新增领域功能、默认值或解释规则；功能及其类型由对应领域包拥有。React 类型（尤其是 Props）优先复用 Vanilla 或核心包的公开契约，仅为 JSX、上下文、生命周期等框架差异定义类型。
