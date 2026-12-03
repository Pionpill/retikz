# 符号与语义角色

- 错误码 const object enum 的成员名使用 PascalCase，字符串值使用 UPPER_SNAKE_CASE，并包含明确的包或领域前缀
- 模块专属错误码按职责归属命名：成员为 `<Module><Reason>`，值为 `<PACKAGE>_<MODULE>_<REASON>`；通用错误省略模块段。归属按错误语义判断，不按抛错文件目录或单个消费方判断
- 包内错误码集中在统一对象中按模块分组；无必要细分时保留模块兜底码，如 `Compile` / `CORE_COMPILE_ERROR`，不为命名整齐新增分类或拆分错误码对象
- 泛型参数使用 `T` 或 `T` 开头的 PascalCase 语义名，匹配 `^(T|T[A-Z][A-Za-z]+)$`，禁止首尾下划线；由 LLM 自审
- 使用完整的语义词。不得缩写 `direction`、`reference`、`background`；已建立的 TikZ / SVG / CSS 术语如 `stroke`、`fill`、`cx` 例外
- 类型、接口、类、React 组件及 const object enum 使用 PascalCase。hook、store、context 分别使用 `useXxx`、`useXxxStore`、`useXxxContext`；其余值和函数使用 camelCase
- 概念在定义处命名。不得通过 import / export `as` 隐藏 owner 本应解决的命名冲突
- 具名结构必须由符号自身显式表达语义角色，不能依赖字段名、目录或调用位置补足含义；当职责已由类型或局部上下文明确时，字段与局部变量可使用简洁的 `context`、`schema`、`diagnostic(s)`、`options`
- 仅主动推进执行流程的对象使用 `Driver`；消费既有结果并附加产物或诊断的对象按扩展目标命名。返回贡献的方法按动作命名，仅响应事件的回调用 `on<Event>`。
- 名称必须语义自解释；只看变量、参数、属性或函数名，就应能推断其作用、数据类别和适用范围。避免无上下文的 `data`、`value`、`item`、`base`、`target`、`result`、`key` 等泛化名称；只有在类型或局部上下文已经明确职责时才可简化
- namespace、registry、builder 等成员按完整调用表达式判断，如 `vector2.add()`、`registry.get()`；owner 已表达的领域词不在成员名中重复，脱离 owner 的顶层函数必须补足
  通用可读性参考 [Google TypeScript](https://google.github.io/styleguide/tsguide.html#identifiers)、[Microsoft TypeScript](https://github.com/microsoft/TypeScript/wiki/Coding-guidelines#names)、[Airbnb JavaScript](https://github.com/airbnb/javascript#naming-conventions)、[Angular](https://angular.dev/style-guide) 与 [typescript-eslint](https://typescript-eslint.io/rules/naming-convention/)；具体动词、阶段和角色以本规范为准
