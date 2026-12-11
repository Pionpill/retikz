# 流程图（FlowDiagram）

用于**真实执行流、控制流、数据管道、分支判定与反馈循环**。MDX 预览设 `type="flow"`。

## 核心组件与装配

- 使用 `@retikz/diagram-react/flow` 的 `FlowLayout`、`FlowEntities`、`FlowRelations`、`FlowGroup`，根容器用站点封装的 `PreviewFlowDiagram` 配合 `logicFigureGraphProps()`；仅实际使用次要边时传入 `relationKinds={logicFigureRelationKinds}`。
- 卡片文字用 `TextBlock` 两行分层（主标题 `13–14px`，次行 `11–12px` `gray`），靠内容自然定宽，不硬写巨大 `minimumSize`。

## 语义词汇与角色配对

`logicFigureGraphProps()` 注入以下 `kind` 词汇，**必须按合法 `role` 配对**（否则运行期校验抛错）：

| `kind`                     | 合法 `role`                                | 含义                                   |
| -------------------------- | ------------------------------------------ | -------------------------------------- |
| 省略                       | 实际语义角色                               | 普通主链节点                           |
| `docs.logic.important`     | `participant` / `activity` / `concept`     | 重要逻辑（`dodgerblue`）               |
| `docs.logic.importantData` | `event` / `state` / `gateway` / `resource` | 重要数据契约（`darkorange`）           |
| `docs.logic.secondary`     | 全部                                       | 辅助、背景或派生内容（无描边中性底色） |
| `docs.logic.algorithm`     | `activity`                                 | 算法或性能机制（`darkviolet`）         |

- 主链关系省略 `kind`（保持实线）；次要依赖、缓存注入与缓存短路旁路（如 `prepared` 命中跳过主计算链路）统一用 `role: BuiltinRelationRole.Dependency` + `kind: LogicFigureRelationKind.Secondary`（虚线）。

## 规模控维

按节点规模控制外形、强调色与分组，避免小图出现“彩虹图”或全图上色：

| 规模 | 节点数 | 外形（`role`）                             | 强调色（`kind`）                                         | 分组与线型                         |
| ---- | ------ | ------------------------------------------ | -------------------------------------------------------- | ---------------------------------- |
| 小图 | ≤ 5    | 统一 1 种（最多 2 种），不强行混用多种轮廓 | 中性基底 + 最多 1 种强调色（可配 `secondary`）           | 不分组；最多区分主链实线与辅助虚线 |
| 中图 | 6–9    | 最多 2 种主要外形                          | 中性基底 + 最多 2 种强调色，强调节点不过半               | 仅存在明确跨层或并行边界时加分组   |
| 大图 | ≥ 10   | 按真实语义区分 `role`                      | 最多 2 种强调色 + `secondary`（第三类才用 `darkviolet`） | 善用分组降噪，跨图同对象保持同色   |

## 布局、换行与路由

- **线性主链与纵向子步骤组**：主流程默认沿单一水平线展开（`FlowLayout kind="linear" direction="right" align="center"`），横表主流程、纵表某阶段的内部子步骤；复合阶段用 `FlowGroup`（`caption.side="top"`）纵向包起子步骤，并直接以 group `id` 作为关系端点。辅助或可选输入放在同一列纵向 `FlowLayout` 下方，配 `excludeFromBounds={[...]}` 保持主轴严格水平居中，用 `Secondary` 虚线箭头指向对应 group 或步骤。
- **形态克制与数据重心**：以数据结构演进为主线的流程图优先统一外形（全用 `role: 'activity'`），仅用 `LogicFigureEntityKind.Important` 高亮核心数据结构、转换函数退为中性灰框，避免为区分角色强行混用多种轮廓；`role: 'resource'`（`ellipticCapsule`）不支持 `{ side, fraction }` 侧边锚点，需显式 `side` 路由时改用 `activity` 或 `state`。
- **单阶段概念图的来源与重点**：展示单一阶段的内部步骤流（如 `resolve`）时，不只平铺串行方框；将各步依赖的外部来源（上下文、默认配置、注册表、资源表）作为 `Secondary` 卡片挂在对应步骤正上方或正下方（配 `excludeFromBounds` + 纵向虚线箭头），并用 `LogicFigureEntityKind.Important` 高亮该阶段的核心机制步骤。
- **间距与侧边汇入**：省略常规 `gap` / `rowGap` / `columnGap` 沿用默认间距（仅需贴合预览高度时微调）；辅助输入从侧边或正下方汇入具体阶段/分组。
- **多行网格折返**：多行 `FlowLayout kind="grid"` 使用 `routing={{ kind: 'orthogonal' }}` 时在 `PreviewFlowDiagram` 上设 `layout={{ direction: 'down' }}`，使行间折返走两行走廊而不绕外圈压过中排。
- **单折角与边标签**：单折角优先用 `routing={{ kind: '|-' }}` 或 `'-|'`；`-|` 终点走 `top`/`bottom`、`|-` 起点走 `top`/`bottom`，禁止与水平 `side`（如 `target.side = 'left'` 配 `-|`、`source.side = 'right'` 配 `|-`）混配以免竖段贴边相撞。2 行汇入/分出或 `bottom` 已被 `Secondary` 卡片占用时，改用 `routing={{ kind: 'orthogonal' }}` 并配同侧 `overlap: 'separate'`。`|-` / `-|` 折线上带文字时，使用 `label: { text, position: 0.72 }`（或合适比例）将标签移到水平臂中段，避免压在 90° 拐角上。
- **分组与齐边**：仅在包裹复合阶段内部子步骤、区分并行链路或明确跨层边界时使用 `FlowGroup` + `caption`，普通纯串行单步不加；换行 Flow 的纵向父布局设 `containerWidth="match-largest"`，横向行设 `itemWidth="fill"`，纵向同组并列节点用 `itemWidth="match-largest"`。
