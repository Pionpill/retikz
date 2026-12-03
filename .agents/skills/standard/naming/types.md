# 类型命名与引用

## 类型名称的组合

类型命名遵循：**前缀表达状态或阶段，主体表达领域对象，后缀表达用途或结构角色；只保留有区分价值的部分**。适用于各包的具名数据类型，不要求每个名称都同时包含前缀和后缀。

- 前缀必须描述整个类型在所属领域内的保证，不能因为个别字段已处理就给整个对象加阶段前缀；阶段词统一见 [分层命名](files-and-stages.md#按语义阶段命名符号)
- 主体及后缀明确数据用途，如 `MergedNodeStyle`、`CompiledNodeLayout`；结构角色如 `NodeResolveContext`、`NodeDefinition` 无需额外阶段前缀。避免用 `Data`、`Info` 等泛词掩盖真实用途
- 除下述 Vanilla 作者工厂与 React 组件外，输入类型统一使用 `InputXxx`，包括 authoring、操作参数、Definition 和 Options 输入；用途与角色保留在后缀，如 `InputNodeLayout`、`InputNodeOptions`、`InputNodeDefinition`，不使用 `XxxInput`。此前缀不限定所属包，也不表示输入未经类型检查；仅在需要独立输入契约时定义类型
- React 包已有的显式组件名由本包 `<领域>DisplayName` 常量对象维护；成员用组件名，值用 `Retikz<领域><组件名>`（PascalCase，如 `RetikzKernelCoordinate`）。不为命名改变原有组件识别方式。
- Vanilla 作者工厂的选项对象命名为 `XxxOptions`，形参用 `options`，构造结果仍用 `InputXxx`。React 组件输入命名为 `XxxProps`；有对应工厂时从其 Options 派生，只补充或替换 JSX 特有字段，无对应工厂时不另造 Options
- 仅为实际存在且需要区分的形态命名，不为凑齐命名结构新增类型、包装或状态；既有 `IRXxx`、`InputXxx`、`BuiltinXxx` 等专用角色按分层规则使用，不堆叠同义限定词
- 函数仍用“动作 + 对象”，如 `mergeNodeStyle`；变量按实际内容命名，如 `mergedNodeStyle`，局部上下文明确时可简化。枚举成员、常量、目录和文件继续遵循各自形式，不机械套用类型组合

## 类型引用与参数形态

- 属性已有可直接引用的具名类型时，必须直接使用，不通过宿主对象索引取类型；例如用 `ReadonlyArray<Transform>`，不用 `SubtreeCompileRuntime['context']['transformChains']`。集合元素已有类型时同样直接引用，不绕写 `Array<CompileOutput['bounds'][number]>`
- 仅在需要保留泛型关联或字段没有独立具名类型时使用 `T['field']`，必要时取 `[number]`；不为消除索引访问另造纯别名，普通标量直接使用其类型
- 跨文件共享或导出的阶段产物类型必须在 `types.ts` 显式声明，由实现函数引用标注；禁止用 `ReturnType<typeof fn>` / `Parameters<typeof fn>` 从实现反向推导导出类型
- 函数只消费单个字段值时，优先直接接收该值，调用传 `output.bounds`；确实以原对象的字段子集协作时才用 `Pick<T, K>`，不为类型关联额外保留对象层
- 直接引用类型时保留字段原有的可选性、只读性与泛型关系，如 `LayoutProposal | undefined`、`ReadonlyArray<Transform>`；局部可变收集数组用 `Array<元素类型>`，不因简写擅自使用 `NonNullable` 或改变容器约束
