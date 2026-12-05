# 逻辑与架构图（LogicFigure）

用于**非执行顺序的静态关系**：包与模块依赖、架构分层、信号 → owner 映射、内置与自定义汇聚以及职责边界。MDX 预览设 `type="illustration"`。

## 核心组件

- 使用 `@/modules/docs/components/logic-figure` 导出的 `LogicFigure`、`LogicFigureRelation`、`LogicFigureFrame`、`LogicFigureFrameTitle`。
- 禁止用箭头把静态架构分层或包依赖伪装成伪执行流程。

## 常见关系画法

| 关系类型            | 画法                                         |
| ------------------- | -------------------------------------------- |
| 信号 → owner / 结果 | 平行成对映射，文件路径放次行                 |
| 包 / 层依赖         | 分组与依赖边，不制造伪执行顺序               |
| 内置与自定义汇聚    | 同级入口进入 resolver，诊断从实际决策点分出  |
| 缺省回退 / 优先级   | 编号候选或优先级栈，标明“仅当前项缺省时继续” |

## 分组框与连线

- **语义分组**：用 `LogicFigureFrame` + 直接子元素 `LogicFigureFrameTitle`，紧包内容、无背景填充（`background={{ fill: 'none' }}`）、左上角灰色标题。只有一个分组时不加外框。
- **跨组连线**：跨组关系写在分组外，直接连接实际节点 `id`。
- **正交与标签**：优先按稳定 `id` 或 `{ id, anchor: 'tip-0' }` 连线，直连用 `horizontalTo` / `verticalTo`，折角用 `|-` / `-|`，多段正交用 `-|-` / `|-|`；关系文字放 Path / Draw 的 `label`（12px `gray`），省略与默认一致的属性。
