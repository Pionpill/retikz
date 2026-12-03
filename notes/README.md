# retikz 内部文档地图

这里记录项目设计与决策；面向使用者的说明见[文档站](../apps/docs)。

## 按职责查找

| 范围      | 入口                                                                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 全仓      | [能力与包边界](./architecture/capability-design.md)、[包拓扑与发布组](./architecture/package-topology.md)、[其他长期架构设计](./architecture/) |
| Kernel    | [Kernel 内部文档](../packages/kernel/_notes/README.md)：基础契约、绘图编译、渲染与宿主                                                         |
| Library   | [Library 内部文档](../packages/library/_notes/README.md)：Extension、Standard 与 Layout                                                        |
| Schematic | [Schematic 内部文档](../packages/schematic/_notes/README.md)：Graph 关系语义与 Diagram 自动制图                                                |
| Viz       | [Viz 内部文档](../packages/viz/_notes/README.md)：Data、Plot、Chart 与 Table                                                                   |
| 评测工具  | [Eval 设计](../apps/eval/_notes/design.md)                                                                                                     |

[功能比较方法](./feature-comparison.md)约定证据口径与反馈格式；比较对象和维度见各组的 `_notes/analysis/`。

## 写到哪里

- 长期架构放在主责组的 `_notes/architecture/`；约束多个分组的共同原则才放在根 [architecture](./architecture/)。
- 版本目标写入主责组的 `_notes/roadmaps/[family]/`。未排期事项只写在最小职责范围的 `_notes/TODO.md`。
- 设计决策写入 `_notes/decisions/[family]/`：当期提案按中版本编号，长期决策按主题放在 `settled/`。Accepted 表示设计获批，不代表已实现或发布。
- 可复用的分析方法和有长期参考价值的快照放在 `_notes/analysis/`；快照须标明时间、范围和效力。
- 一次性计划、恢复状态和评审证据放在根或就近 notes 的 `plans/`、`reports/`，由 Git 忽略，不当作长期设计或发布记录。

## ADR 检索

先用 `pnpm adr:search 网格 --owner diagram` 搜索标题、摘要与关键词，可加 `--version v0.1` 缩小范围。默认最多返回 10 条摘要，不输出正文；多词要求全部命中。

未命中时更换同义词、扩大范围或加 `--body` 补查正文。选中后阅读全文并追踪前置 / 替代 ADR；摘要不代表实现状态，发布全文审计仍按 [发包流程](../.agents/skills/flow/publish/SKILL.md) 执行。元数据规范见 [设计标准](../.agents/skills/develop/feature/architecture.md)，全仓校验用 `pnpm adr:search --check`。

## 文档头区与效力

- `architecture/` 长期文档在标题后至少写明：`状态`、效力或不负责的范围、当前基线或“不跟版本”、关联真源。已实现能力不能继续写成“包未建立 / owner 待定 / 首个 ADR 决定”。
- `analysis/` 写明快照日期、被评版本或 commit、覆盖范围和是否可作为当前契约。历史评分与经验阈值可以保留，但再次立项前必须按当前实现复验。
- `README.md` 只维护当前目录、当前入口和生命周期，不复制具体 API、schema 字段或 milestone 实现细节。
- roadmap 可持续更新；Accepted ADR 只增补状态或 supersede。长期架构直接更新当前判断，不用历史段落与当前规则并列充当双真源。

## 打包约束

包内 `_notes/` 是仓库协作资料，不进入 npm 包。发布包继续依赖各自 `package.json` 的 `files` 白名单，只发布 `dist/**/*`、`README.md`、`LICENSE` 和 `package.json`。
