# Standard Shared

纯分层架构包的包级 `src/shared/` 是无依赖共享层，承载跨 schemas / contract / providers / resolve / pipeline / compile 复用的稳定词汇、纯函数、映射和工具类型。

能力/实体列表目录（包级或家族内）下的共享基础使用 `_shared/`（如 `src/_shared/`、`<domain>/_shared/`），承载已有多个消费方的基础类型、词汇、公共 schema 片段与纯工具；可以依赖允许的下层契约，不得反向依赖同级功能模块或整合入口，包括 type-only 导入。具备独立领域 schema / contract / resolve / pipeline 的基础子系统使用具体语义目录 `_<domain>`（如 `_chart`、`_diagram`、`_layout`），不塞进 `_shared/`。领域状态、调度与专属算法留在具体 owner，不因复用而整体搬入共享层。

进入 `shared/` / `_shared/` 的内容必须已有明确的跨 owner 或跨层复用；单一 owner 专用内容留在 owner 内，预期未来可能复用不构成共享层所有权。

## 放什么

- 跨层复用且不含领域语义的纯函数：`parseXxx()`、`isXxx()`、原子值转换；`isXxx(value: unknown)` 仅限真实 `unknown` 外部边界或公开 API 守卫，不得为已类型化内部联合封装运行时结构探测。Vanilla authoring `normalizeXxx` 与 Core / Plot `resolveXxx` 都留在各自 owner，不因同名而上移。
- 不属于单个 IR schema 的通用 vocabulary：anchor / side 等。
- 无状态映射、索引和查表数据。
- 通用类型工具：`ValueOf`、`AssertEqual` 等。

包级共享层不要放具体 IR schema 私有常量、provider definition、compile 状态、renderer primitive、业务 registry，也不要依赖 `schemas` 及以上层。

## 组织

- 主题复杂时用 `shared/<topic>/{constants,types,utils,index}.ts`（能力列表目录下为 `_shared/<topic>/...`）。
- 简单工具可保留单文件，如 `shared/types.ts`、`shared/position.ts`（或 `_shared/...`）。
- 模块外只从共享层 barrel 或稳定子域 barrel 导入，例如 `../shared`、`../_shared`、`../../_shared`、`../../shared/geometry` 或包公开入口；主题内部文件可相邻导入。

## Vocabulary

- const object enum 用单数 PascalCase，成员 key 用 PascalCase，值保持用户 / IR 使用的字符串。
- 对象与派生类型同名、同文件定义导出，命名遵循 [命名规范](../naming/SKILL.md)；保留有实际值语义的 `Value` 名称。`InputXxx` 按实际输入契约归属 owner，不因使用 Input 前缀就放入 shared；不得在 shared 建立平行领域契约。
- 消费 shared vocabulary 时使用枚举成员，不写裸字符串。
- 避免无意义别名，例如不要把 `WebSide` 原样包成 `NodeLabelBoundarySide`。

## JSDoc

- `const` 变量默认写中文 JSDoc；只有特别简单、局部且名称已完整表达语义的常量可以省略。
- 导出的 const object enum、映射表、关键字集合及其有契约语义的成员或属性必须逐项说明。
