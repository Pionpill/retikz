# Retikz 文档插图路由

用于文档中的机制图、流程/架构图、数据结构快照、代码实体块与几何示意图。先按图要回答的问题选定图种，再只读对应单文件细则。

## 按图种路由

| 图要表达的内容                               | 选用图种                            | 预览 `type`                                | 细则文件                            |
| -------------------------------------------- | ----------------------------------- | ------------------------------------------ | ----------------------------------- |
| 真实执行流、阶段管道、分支判定、循环与回调   | 流程图（`FlowDiagram`）             | `flow`                                     | [流程图](flow.md)                   |
| 包/层依赖、静态架构分层、概念映射与职责边界  | 逻辑与架构图（`LogicFigure`）       | `illustration`                             | [逻辑与架构图](logic-figure.md)     |
| 容器存储、键值索引、数组/队列/栈/链表/树快照 | 数据结构图（`Collection`）          | `illustration`                             | [数据结构图](collection.md)         |
| 类型/类/对象/函数结构与字段级分区连线        | 代码实体与结构块（`Block`）         | `code`（纯基础 `Block` 用 `illustration`） | [结构块与代码实体](block.md)        |
| 几何坐标、盒模型、裁剪收缩、连续状态对照     | 几何与状态示意图（Kernel 基础原语） | `illustration`                             | [几何与状态示意图](illustration.md) |

## 全图通用约束

- **文件与嵌入**：全部使用 retikz 自绘，单份 `<name>.tsx` + `<name>.i18n.ts`（接收 `lang?: Lang`），静态无 hook 或外部副作用；MDX 用 `<ComponentPreview files="..." mode="simple" type="flow|code|illustration" />`（不写 `size` 与多余 `hideCode`）。
- **视觉编码**：

| 对象                    | 编码                                                        |
| ----------------------- | ----------------------------------------------------------- |
| 普通文字、主节点        | `currentColor`                                              |
| 辅助说明、次行、边标签  | 12px `gray`                                                 |
| 普通连线                | 默认色实线（不手动覆写 `stroke`）                           |
| 重点类别区分            | `darkorange`、`dodgerblue`；第三类才用 `darkviolet`         |
| 错误 / 成功             | `red` / `green`（仅表达状态）                               |
| 虚构的几何辅助线        | `gray` dotted（`dashPattern={[1, 4]}` + `lineCap="round"`） |
| 真实次要依赖 / 辅助边界 | dashed（主数据流保持实线）                                  |

- **通用原则**：默认中性色组织全图，强调色只聚焦核心机制或对比，同一对象跨图保持同色；卡片优先短标题（14px）+ 一行次要说明或准确源码标识符（12–13px `gray`），不塞三行以上大卡片。
- **响应式与尺寸**：根容器设 `style={{ maxWidth: '100%', height: 'auto' }}`，收紧多余空白；`mode="simple"` 按图自然高度展示，不设 `size`。
- **视觉核验**：在桌面约 1440px（必要时加窄屏）及明暗主题下核对 `zh` / `en` 渲染（无横向滚动、重叠、裁切、跨线或失衡空白）；可用 [check-figure-preview.mjs](../scripts/check-figure-preview.mjs) 批量截屏（输出到被忽略的 `notes/reports/figure-preview/`）。未执行浏览器复核时必须显式说明。
