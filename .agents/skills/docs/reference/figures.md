# Retikz 叙述图、逻辑图与数据结构图

用于架构、概念、执行流程、状态演进与数据结构说明图。全部使用 retikz 自绘，单份 `<name>.tsx` + `<name>.i18n.ts`（接收 `lang?: Lang`），MDX 写 `<ComponentPreview files="..." hideCode type="flow|illustration" />`（使用 `FlowDiagram` / `FlowLayout` / `FlowEntities` / `FlowRelations` 为 `flow`，其余为 `illustration`）。静态图不带 hook 或外部副作用。

## 选型与表达

- **真实执行 / 控制流**：用 `@retikz/diagram-react/flow`（`FlowDiagram`、`FlowLayout`、`FlowEntities`、`FlowRelations`），配合 `logicFigureGraphProps()` 与 `relationKinds={logicFigureRelationKinds}`（仅实际用到次要边时传入）。
- **非流程关系 / 架构分层**：用 `@/modules/docs/components/logic-figure` 的 `LogicFigure` / `LogicFigureRelation`。
- **数据结构快照**：解释收集、存储、索引、引用或作用域时，直接画真实数据结构和具体示例数据，用 `@retikz/standard-react/collection` 的 `Array`、`Map`、`Matrix`、`Stack`、`Queue`、`Chain`、`Tree`（`type="illustration"`），不用“收集 → 处理 → 输出”文字框敷衍。
- **连续状态实例**：讲多阶段变换或状态演进时，除 Flow 外就近展示同一具体对象的初态、关键中间态与终态（保持对象身份、配色与尺度一致）。

| 关系类型            | 画法                                         |
| ------------------- | -------------------------------------------- |
| 执行或数据先后      | 一条主流程，辅助输入从侧边汇入具体阶段       |
| 信号 → owner / 结果 | 平行成对映射，文件路径放次行                 |
| 包 / 层依赖         | 分组与依赖边，不制造伪执行顺序               |
| 内置与自定义汇聚    | 同级入口进入 resolver，诊断从实际决策点分出  |
| 前后状态 / 模式对比 | 对照排列，不变量与尺度一致                   |
| 缺省回退 / 优先级   | 编号候选或优先级栈，标明“仅当前项缺省时继续” |

## 视觉编码与站点词汇

| 对象                    | 编码                                                        |
| ----------------------- | ----------------------------------------------------------- |
| 普通文字、主节点        | `currentColor`                                              |
| 辅助说明、次行、边标签  | 12px `gray`                                                 |
| 普通连线                | 默认色实线（不手动覆写 `stroke`）                           |
| 重点类别区分            | `darkorange`、`dodgerblue`；第三类才用 `darkviolet`         |
| 错误 / 成功             | `red` / `green`（仅表达状态）                               |
| 虚构的几何辅助线        | `gray` dotted（`dashPattern={[1, 4]}` + `lineCap="round"`） |
| 真实次要依赖 / 辅助边界 | dashed（主数据流保持实线）                                  |

Flow 逻辑图 `kind` 词汇（通过 `logicFigureGraphProps()` 注入）：

| `kind`                     | 适用 `role`                                | 含义                                   |
| -------------------------- | ------------------------------------------ | -------------------------------------- |
| 省略                       | 实际语义角色                               | 普通主链节点                           |
| `docs.logic.important`     | `participant` / `activity` / `concept`     | 重要逻辑（`dodgerblue`）               |
| `docs.logic.importantData` | `event` / `state` / `gateway` / `resource` | 重要数据契约（`darkorange`）           |
| `docs.logic.secondary`     | 全部                                       | 辅助、背景或派生内容（无描边中性底色） |
| `docs.logic.algorithm`     | `activity`                                 | 算法或性能机制（`darkviolet`）         |

- 默认中性色组织全图，强调色只聚焦真正的核心机制或对比；同一对象跨图保持同色。
- `relation` 主链省略 `kind`，次要依赖用 `docs.logic.secondary`。仅在需要区分多条并行链路时使用 `group`，普通串行主链不加。

按节点规模控制外形、强调色与分组维度，避免小图出现“彩虹图”或全图上色：

| 规模 | 节点数 | 外形（`role`）                             | 强调色（`kind`）                                         | 分组与线型                         |
| ---- | ------ | ------------------------------------------ | -------------------------------------------------------- | ---------------------------------- |
| 小图 | ≤ 5    | 统一 1 种（最多 2 种），不强行混用多种轮廓 | 中性基底 + 最多 1 种强调色（可配 `secondary`）           | 不分组；最多区分主链实线与辅助虚线 |
| 中图 | 6–9    | 最多 2 种主要外形                          | 中性基底 + 最多 2 种强调色，强调节点不过半               | 仅存在明确跨层或并行边界时加分组   |
| 大图 | ≥ 10   | 按真实语义区分 `role`                      | 最多 2 种强调色 + `secondary`（第三类才用 `darkviolet`） | 善用分组降噪，跨图同对象保持同色   |

## 节点、分组与布局

- **Entity 粒度**：按读者需要追踪的动作、判断、独立输入与关键中间结果拆节点；中大图按真实语义区分 `role`，小图（≤ 5 节点）优先外形统一。
- **卡片与文字**：优先短标题（14px）+ 一行次要说明或可搜索的准确源码标识符（12–13px `gray`，Flow 用 `TextBlock` 数组分层），不塞三行以上大卡片；同级字号与内边距一致，靠内容自然定宽，不硬写巨大 `minimumSize`。
- **语义分组**：非 Flow 图用 `LogicFigureFrame` + 直接子元素 `LogicFigureFrameTitle`（紧包内容、无背景填充 `background={{ fill: 'none' }}`、左上角灰色标题）；Flow 内用 `FlowGroup` + `caption`。只有一个分组时不加外框；跨组连线放分组外并连接实际节点 id。
- **正交连线与标签**：优先按稳定 id 或 `{ id, anchor: 'tip-0' }` 连线；直连用 `horizontalTo` / `verticalTo`，折角用 `|-` / `-|`，多段正交用 `-|-` / `|-|`，不手算坐标。关系文字放 Path / Draw 的 `label`（12px `gray`），与默认一致的属性省略。
- **Flow 布局与换行**：
  - 默认横向展开，省略 `gap` / `rowGap` / `columnGap` 沿用默认间距；放不下时分行（每行左到右）。多行 `FlowLayout kind="grid"` 使用 `routing={{ kind: 'orthogonal' }}` 时设 `layout={{ direction: 'down' }}`，使行间折返走两行走廊而非绕外圈压过中排；单折角用 `|-` / `-|`。
  - 换行 Flow 图的纵向父布局设 `containerWidth="match-largest"`，各横向行设 `itemWidth="fill"` 保持左右齐边；纵向同组并列 Entity 用 `itemWidth="match-largest"`。
  - `Layout` 保持响应式 `maxWidth: '100%', height: 'auto'`，收紧多余空白后按 [尺寸测量](demos-and-controls.md#预览尺寸与取景测量) 确认档位。

## 数据结构图细则（Collection 组件）

- **选型**：按真实结构选用 `Array`（一维槽位）、`Map`（键值成对，不暗示顺序/哈希桶）、`Matrix`（二维行列保留空格）、`Stack` / `Queue`（标栈顶/队首尾，按需 `arrow` 开关进出箭头）、`Chain`（串并联单元）、`Tree`（仅 `root`，`null` 占位缺失子槽，节点长文本改圆角矩形不缩字）。
- **三入口选择**（Cell 集合）：嵌套 JSON 优先 `data`；逐格 id/样式/引用用显式输入（`entries` / `items`）；纯占位示意用 `skeleton`。普通 JS 对象键值在正文与 JS `Map` 区分说明。
- **绘制风格**：Cell 默认直角无描边，Map 键/字段名用深填色、值与数组槽位用浅填色，强调某条目时键值用同一强调色深浅配对（仅调 `fillOpacity`，文字保持 `currentColor`）；标题优先用集合自带 `label`（12px，`opacity: 0.8`），不压住数据或箭头。
- **操作与引用**：写入/查询/出栈等动作直接标在对应槽位或连线上，真实先后用 `1. / 2. / 3.`，静态引用不强加序号；从真实字段出发连引用线，不把对象展开误画成复制。

## 视觉核验

在桌面约 1440px（必要时加窄屏）及明暗主题下核对 `zh` / `en` 实际渲染：无横向滚动、重叠、裁切或失衡空白，换行 Flow 各行左右外框对齐。有 Playwright 环境时可运行 `.agents/skills/docs/scripts/check-figure-preview.mjs`（截图输出至被忽略的 `notes/reports/figure-preview/`）。未做浏览器检查时明确标注“视觉复核未执行”。
