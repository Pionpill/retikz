---
name: standard-name
description: 新增、移动、拆分或审查 Retikz 源码目录、文件、导出类型、函数、枚举、registry 或框架组件命名时使用，确保符合仓库命名规范。
---

# 标准命名

`standard-name` 是 Retikz 源码命名的唯一真源。先确定 owner 与职责，再从下表选择目录、文件和符号名。领域 skill 只说明行为与归属，不重复定义命名。

## 通用形式

- 错误码 const object enum 的成员名使用 PascalCase，字符串值使用 UPPER_SNAKE_CASE，并包含明确的包或领域前缀
- 模块专属错误码按职责归属命名：成员为 `<Module><Reason>`，值为 `<PACKAGE>_<MODULE>_<REASON>`；通用错误省略模块段。归属按错误语义判断，不按抛错文件目录或单个消费方判断
- 包内错误码集中在统一对象中按模块分组；无必要细分时保留模块兜底码，如 `Compile` / `CORE_COMPILE_ERROR`，不为命名整齐新增分类或拆分错误码对象

- 泛型参数使用 `T` 或 `T` 开头的 PascalCase 语义名，匹配 `^(T|T[A-Z][A-Za-z]+)$`，禁止首尾下划线；由 LLM 自审
- 同组 re-export 按来源路径排序，具名导出成员按名称排序；存在初始化副作用依赖时保留执行次序，不为排序改变语义；由 LLM 自审

- 使用完整的语义词。不得缩写 `direction`、`reference`、`background`；已建立的 TikZ / SVG / CSS 术语如 `stroke`、`fill`、`cx` 例外
- 目录与非组件文件的语义部分使用 kebab-case；内部领域基础目录使用 `_<domain>` 的条件见 [分层命名](references/layers.md)。源码名通常用一至两个语义词，只有确实区分独立概念时才用第三个；`.test` / `.demo` / `.data` / locale 后缀不计入词数

- 类型、接口、类、React 组件及 const object enum 使用 PascalCase。hook、store、context 分别使用 `useXxx`、`useXxxStore`、`useXxxContext`；其余值和函数使用 camelCase
- 类方法统一使用普通方法语法，不用箭头函数类字段代替；需要脱离实例调用时显式绑定或转发，保留调用方依赖的 `this` 和回调身份
- 同一文件的顶层类型和函数按依赖顺序声明：被引用的类型或被调用的函数在前，使用方在后；不适用于类成员
- 类成员按“属性 → get / set 访问器 → 构造函数 → 公开方法 → 私有方法”排列；同一属性的 get / set 相邻，同一方法的重载声明与实现相邻，方法名应直接表达动作与职责
- `index.ts` 只用作目录 barrel：导出 owner 的稳定表面，不承载业务逻辑
- 默认按语义单文件组织强相关声明，仅内容较多且职责或依赖确需分离时拆技术分类文件；拆分后 `types.ts` 放导出或 owner 内共享类型，`constants.ts` 放稳定常量与 const object enum，`utils.ts` 只放没有更窄职责的纯 helper
- 仅由一个函数消费且与其流程强关联的私有 helper 放入消费者函数体内；同一消费者的多次调用和 helper 自递归不算多个消费者。具有独立算法、明确阶段职责或稳定回调身份的函数保留边界；移动时保持状态初始化、捕获值和执行时序
- 仅由一个函数使用的私有常量放在该函数内，靠近使用处
- 概念在定义处命名。不得通过 import / export `as` 隐藏 owner 本应解决的命名冲突
- 具名结构必须由符号自身显式表达语义角色，不能依赖字段名、目录或调用位置补足含义；当职责已由类型或局部上下文明确时，字段与局部变量可使用简洁的 `context`、`schema`、`diagnostic(s)`、`options`

## 命名核心准则

- 仅主动推进执行流程的对象使用 `Driver`；消费既有结果并附加产物或诊断的对象按扩展目标命名。返回贡献的方法按动作命名，仅响应事件的回调用 `on<Event>`。

- 名称必须语义自解释；只看变量、参数、属性或函数名，就应能推断其作用、数据类别和适用范围。避免无上下文的 `data`、`value`、`item`、`base`、`target`、`result`、`key` 等泛化名称；只有在类型或局部上下文已经明确职责时才可简化
- 函数通常采用动宾短语：前面的动词表达动作，后面的名词表达对象或细节，如 `resolvePath`、`formatName`、`isKeyEqual`；不要使用 `keyEqual` 这类缺少动作的名称。导出函数使用完整领域语义，如 `admitInspectionSelection`；仅内部使用且上下文已明确时可简化为 `admitSelection`
- 变量、参数和属性通常采用“形容词或分类限定词 + 类别名”结构，最后一个单词表示其类别，如 `nodeSchema`、`basePath`。布尔值使用可读的谓词形式，如 `isKeyEqual` 或 `hasSelection`
- 函数内部的变量、集合与 helper 同样要求语义自解释；集合名体现元素与容器角色，重要集合声明补 JSDoc，具体规则见[变量与角色](references/variables.md)
- namespace、registry、builder 等成员按完整调用表达式判断，如 `vector2.add()`、`registry.get()`；owner 已表达的领域词不在成员名中重复，脱离 owner 的顶层函数必须补足

通用可读性参考 [Google TypeScript](https://google.github.io/styleguide/tsguide.html#identifiers)、[Microsoft TypeScript](https://github.com/microsoft/TypeScript/wiki/Coding-guidelines#names)、[Airbnb JavaScript](https://github.com/airbnb/javascript#naming-conventions)、[Angular](https://angular.dev/style-guide) 与 [typescript-eslint](https://typescript-eslint.io/rules/naming-convention/)；具体动词、阶段和角色以本规范为准

## 类型名称的组合

类型命名遵循：**前缀表达状态或阶段，主体表达领域对象，后缀表达用途或结构角色；只保留有区分价值的部分**。适用于各包的具名数据类型，不要求每个名称都同时包含前缀和后缀。

- 前缀必须描述整个类型在所属领域内的保证，不能因为个别字段已处理就给整个对象加阶段前缀；阶段词统一见 [分层命名](references/layers.md#按语义阶段命名符号)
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

## 按需读取

| 修改对象                                                                                  | 必读 reference                          |
| ----------------------------------------------------------------------------------------- | --------------------------------------- |
| Source IR 一级属性或 defaults 通道                                                        | [字段语义](references/source-fields.md) |
| 函数、谓词、阶段动词                                                                      | [函数](references/functions.md)         |
| 变量、属性、参数、具名结构角色                                                            | [变量与角色](references/variables.md)   |
| schema / Input / Canonical / Definition / registry、Context / State / Runtime、目录或文件 | [分层命名](references/layers.md)        |

按真实输入、输出、副作用和 owner 判断名称；检查 get 是否隐藏创建、parse/normalize/resolve 是否混用、局部简称是否泄漏到公共面。通用短名只在相邻类型与表达式已唯一限定时使用，不为缩短名字牺牲语义。
