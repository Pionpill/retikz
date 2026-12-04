---
description: 五类代码实体保留独立的 Graph schema，使用同一套 Standard Block 呈现和连接。
keywords: 'ObjectBlock、TypeBlock、ClassBlock、InstanceBlock、FunctionBlock'
---

# ADR-024：代码实体映射到 Standard Block

- 状态：Accepted
- 决策日期：2026-12-04
- 关联：[自定义代码实体](./019-code-block-contract.md) · [早期函数提案](./021-function-block.md)

## 决策

实体事实由 Graph 持有，不把访问控制、泛型和函数签名加入通用绘图包。持久化时各实体有自己的严格 schema 和 type，不要求作者手写布局；编译时只产生一棵 Standard Block 树。不增加 Core 锚点、新渲染器或另一套连线协议。既有自定义 CodeBlock Definition 与其宿主契约不变。

| 实体          | 非空时生成的分区（默认顺序）                                                 | 默认主题 |
| ------------- | ---------------------------------------------------------------------------- | -------- |
| ObjectBlock   | templates、attributes、methods                                               | 蓝       |
| TypeBlock     | templates；definition 或 attributes、methods                                 | 蓝       |
| ClassBlock    | templates、attributes、staticAttributes、constructor、methods、staticMethods | 绿       |
| InstanceBlock | templates、attributes、constructors、methods                                 | 绿       |
| FunctionBlock | templates、params、body、returns                                             | 橙       |

类型块的表达式与结构互斥。definition 不能与任何结构字段（包括空数组）同传；继承或组合说明由 Block.note 放在标题右侧底部，不建独立分区。省略 hiddenSectionTitles 时默认隐藏所有实体的 Templates 标题以及类的 Constructor 标题，显式 false 显示全部；true 隐藏全部分区标题，键数组只隐藏指定标题，不影响连接或内容布局内边距。不引入模式字段；泛型与名称适用于两种写法。

实例可以用 className 标明所属类。类与实例使用 UML 访问标记：未指定的成员为 public，仅出现公开成员时不显示标记；出现 private 或 protected 时所有成员都标记。showVisibility 可显式覆盖。模板参数与绑定统一用 templates，函数体用 body，只展示，不执行。

类的 constructor 可省略；独立构造分区每个重载以名称和访问标记为 label、参数列表为 value，也可以在 methods 中按普通方法展示构造函数。静态属性和方法复用对应成员规则，包括统一的访问标记判断，只区分分区。方法、实例构造函数和参数使用 Standard Field 两列：左侧为名称（含访问修饰符或可选标记），右侧为声明。函数返回文本仍占整行；显式传入 fields 时，每个返回字段独立成行并保留 id，不从类型字符串推导对象结构。

## 消费与验证

Vanilla / React 生成同样的 Graph IR；JSX 和输入绘图仅在宿主适配层转换。sectionOrder 只排已有分区，sectionIds 和顶层成员 id 发布到相同 Core 命名空间，不生成推导路径。连接字段使用 Standard 已有的 in / out。行为用例覆盖三入口 Scene 等价、严格 schema、三组主题、空段省略、分区排序、访问控制和嵌套绘图连接。
