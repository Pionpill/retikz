# 结构块与代码实体图（Block / Code Entities）

用于展示**代码级结构与带分区字段连线的契约图**：TypeScript 类型、类成员、对象/实例快照、函数签名与主体逻辑，以及多分区结构块。MDX 预览设 `type="illustration"`。

## 两层组件选型

- **代码实体优先用 `@retikz/graph-react`**：
  - `TypeBlock`：类型别名、接口、泛型参数、属性与方法签名；
  - `ClassBlock`：类定义（静态/实例属性、构造函数、可见性修饰符与方法）；
  - `ObjectBlock` / `InstanceBlock`：对象字面量或运行期实例字段快照；
  - `FunctionBlock`：函数名、泛型、参数列表、返回值结构与逻辑体（`body` 支持字符串行或嵌入绘图）。
- **自定义分区块用 `@retikz/standard-react/block`**：
  - 根容器 `Block`，按需组合 `BlockHeader` / `BlockContent` / `BlockFooter`、`BlockTitle` / `BlockDescription`、`BlockField`，以及语义分区 `BlockSection`、`BlockInputSection`、`BlockOutputSection`、`BlockLogicSection`、`BlockPropertySection`、`BlockMethodSection`、`BlockConstructorSection`。

## 布局与字段连线

- **宽度控制**：并列或多个实体块显式设 `size={{ x: { kind: 'fixed', value } }}`（常配 `@retikz/layout-react` 的 `FlexLayout` 排列），避免各块因单行文字长度参差不齐。
- **字段首行连线**：跨块引用优先连接字段或分区的具名锚点（自动对齐字段首行中线），不手工估算行高坐标。
- **信息克制**：每块只保留当前章节正在讨论的关键字段与签名，不把整份源码类型原封不动搬进图里。
