# 架构设计与能力边界

先读[全仓能力设计原则](../../../../notes/architecture/capability-design.md)，再按能力 owner 读取包组的 `_notes/architecture/`：设计文档界定使命、输入输出及依赖，完备性文档给出该域的检查面。例：[Data 设计](../../../../packages/viz/_notes/architecture/data-design.md)与[Data 完备性](../../../../packages/viz/_notes/architecture/data-capability-complete.md)。跨域时只补读实际受影响的 owner；用生产者、消费者和最小端到端路径说明为何复用、组合或扩展，而不以现有文件位置定归属。

先判断当前产物是 architecture design、版本 roadmap 还是 ADR。当期 ADR 记录本中版本拟改变的决策；长期 ADR 在 settled 中按主题记录已发布且仍有效的契约；设计检查与实现细节始终写入 ignored plan，不经过“施工蓝图再压缩”的阶段。

功能设计，尤其是公开 API 的命名、默认值和组合行为，优先遵循目标领域最通用的惯例，让人类用户和 AI 调用方都能凭已有知识理解用法、预判行为，减少需要额外记忆的规则。以相同场景下调用方可观察的结果一致为准，内部优先复用已有通用逻辑，不必照搬参考实现。确需偏离惯例时，说明差异和原因。

公开 API 能静态表达的约束应由类型直接排除非法取值和组合，不让调用方等到运行时才发现错误。有 Schema 时，从同一契约推导类型，适配层保留字段间的约束；外部输入仍须在入口校验，无法静态表达的约束再做运行时检查。

## 产物边界

只设计解决当前需求所必需的能力。仅为假想场景预留的机制、配置或扩展点，须先说明当前不需要它的原因并取得用户明确许可，否则不纳入方案。

| 产物                | 负责                                                                | 不负责                                               |
| ------------------- | ------------------------------------------------------------------- | ---------------------------------------------------- |
| Architecture design | 长期问题、整体结构、能力归属、功能边界、关键原则与演进方向          | 版本字段、具体实现和执行步骤                         |
| 版本 roadmap        | 当前版本重点功能、目标与必要边界 / 依赖；当期 ADR 用编号链接        | ADR 细节、实施进度、历史排期、执行及发布记录         |
| 跨版本 TODO         | 未排期的问题、小功能与期望结果，按职责归属入库                      | 版本承诺、执行步骤与验证证据                         |
| ADR                 | 单项功能、核心决策、基础数据结构 / 公开契约、行为、失败语义与兼容性 | 设计检查材料、文件 scope、测试策略和执行过程         |
| Mirror plan         | 设计检查结论；ADR 确认后再细化文件 scope、逻辑、测试、命令和风险    | 改写 ADR 的公开契约、默认 / 失败语义或 breaking 行为 |

当前任务只要求 architecture design 或 roadmap 时，完成对应文档并交人工 review 后停止，不提前进入 ADR 或 plan。进入 ADR 设计时，ADR 与镜像简略 `PLAN.md` 是同一阶段的配套产物。

## 必读

- 根 `AGENTS.md` 的设计原则、IR / Schema / 分层规则。
- 能力性迭代读取 `notes/architecture/capability-design.md` 和所属能力域 completeness 文档。
- 涉及 Core / Plot、Vanilla、框架 adapter、authoring Input、Source IR 规范化或 DOM 子入口时，读取 `notes/architecture/package-responsibility-design.md`。
- 涉及 schema / contract / providers / pipeline / compile 时，按 [分层规范](../../standard/layers/SKILL.md) 分流读取适用层级 references。
- 对应分组的 `_notes/decisions/_template.md` 与目标中版本路线图（路径见下方 roadmap 规范）。

## 按产物加载

- 性能作为目标或验收条件时，按 [性能测试](../../test/performance/SKILL.md) 在镜像 plan 明确操作 owner、消费场景、预算、对照与运行授权范围；长期性能契约才进入 ADR，不因设计任务自动运行基准。
- 版本目标与 roadmap：读 [roadmap](../reference/roadmap.md)。
- 跨版本待办的归属、记录与源码索引：读 [TODO](../reference/todo.md)。
- 当期 ADR 的编号与计划、长期 ADR 的主题与历史记录、两类文档的检索：读 [ADR 与镜像计划](adr.md)。
- Architecture Gate 的审计标准由 [完备性检查标准](architecture.md#能力完备审计) 拥有；阶段顺序与 Plan Gate 读 [Alpha 流程](../../flow/version/alpha.md)。

设计交付到用户要求的产物为止，不从 roadmap 自动进入 ADR，也不从设计获批自动进入实现。Accepted 在人工接受设计或批准执行时记录；它不表示实现完成。实际实施、评审与 Git 操作仍需明确授权。

## 能力完备审计

使用同一套能力归属、内部表达、外部扩展和端到端闭环标准，执行 Alpha 设计门禁或 Beta 代码审计。审计本身只读，不修改 ADR、产品代码、roadmap 或暂存区。

## 模式

| 模式         | 输入                                                                      | 输出                                      | 用途                             |
| ------------ | ------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------- |
| `adr-gate`   | 长期形态的 Alpha ADR、同步简略 plan、当前代码、适用 completeness / AGENTS | 返回调用方的结构化 findings，不写报告文件 | 人工确认前阻止错误归属和局部闭环 |
| `code-audit` | 能力域、当前完整代码、公开表面与架构文档                                  | ignored completeness report               | Beta 入口规划或出口验收          |

调用方必须明确模式；不要把代码评分报告代替 ADR gate，也不要用 ADR 自述代替 Beta 代码证据。

## 共同准备

1. 读取根与被审计包就近 `AGENTS.md`。
2. 读取 `notes/architecture/capability-design.md` 和所属能力域 completeness 文档。
3. 记录 `git rev-parse HEAD` 与 `git status --short`；结束时确认除 ignored report 外没有写入。
4. 涉及 schema / contract / providers / pipeline / compile 时，按 [分层规范](../../standard/layers/SKILL.md) 读取适用层级 references。
5. 读取与结论直接相关的当前代码、测试、公开 barrel 和下游消费方；不能只复述 ADR 或架构文档。

## 共同检查矩阵

每次审计必须逐项给出结论和最小代码证据：

| 检查轴          | 必答问题                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 问题与归属      | 解决的根问题是什么；能力域、主责包、协作包是否正确；是否突破包的“不拥有”边界                                                |
| 内部表达        | schema / IR、纯计算、pipeline / compile 能否通用表达；是否依赖 adapter、demo、chart type 或 renderer 特判                   |
| 外部扩展        | 内置与自定义是否经过同一 contract、registry、resolver、options 和消费路径；错误是否可诊断                                   |
| define-registry | 开放能力是否具备 `XxxDefinition`、`defineXxx`、内置 + 自定义 registry 合并和统一 dispatch；不适用时是否有明确、可验证的理由 |
| 端到端闭环      | 输入、主责包处理、产物、下游执行 / adapter 等价性、tests、docs、provenance / locator 是否覆盖适用边界                       |
| 边界与阶段      | 不支持范围是否清楚；缺口应组合、扩展当前域、下沉、上移、延期还是转 Alpha；当前阶段是否允许该动作                            |

“已有一个内置实现”“某个 adapter 能展示”或“当前代码恰好在该包”都不能作为完备或所有权证据。

## 模式细则

- adr-gate：读 [设计门禁](review.md#adr-gate)，只返回 findings，不写报告。
- code-audit：读 [代码完备审计](architecture.md#代码完备审计)，包含 beta-entry / beta-exit 与报告格式。

Beta 代码审计默认由主控执行；Feature 设计门禁必须有已授权的独立评审。结论必须对应当前代码与同一快照，单 reviewer PASS 不代替主 agent 的 Gate 裁决。审计不改产品、roadmap 或暂存区。

## 代码完备审计

## `code-audit`

### 能力域范围

| 能力域        | 主责与协作包                                       | 完备目标               |
| ------------- | -------------------------------------------------- | ---------------------- |
| Drawing       | math / core / render / react / vanilla / tex       | Drawing Complete       |
| Data          | data 及其 plot 等消费边界                          | Data Complete          |
| Visualization | plot / plot-react / plot-vanilla 及 data/core 接口 | Visualization Complete |

Beta 调用方还必须传入阶段：`beta-entry` 或 `beta-exit`。每个能力域独立审计，主 AI负责汇总跨域重复所有权和依赖方向。

### 报告

写入：

```text
notes/reports/[完备性检查标准](architecture.md#能力完备审计)-YYYY-MM-DD-<domain>-<beta-entry-or-beta-exit>.md
```

报告必须包含：

```md
# Completeness Report: <domain>

日期：
检测范围：
完备性目标：
基准快照：
阶段：beta-entry | beta-exit
覆盖率声明：

## Gate 结论

PASS | BLOCKED | ESCALATE_ALPHA

## 能力矩阵

| 能力面 | 现状简述 | 内置功能 | 扩展功能 | 整体评价 | 边界结论 | 优化方向 |

## Findings

| ID | 等级 | 能力面 | 问题 | 为什么影响完备性 / 边界 | 建议动作 | 坐实依据 |

## 跨包与公开表面

## 建议排期

## 不建议纳入当前能力域
```

`整体评价` 使用 10 分制双分数，单元格固定为三行：

```text
内置分数/扩展分数
<0-10 整数>/<0-10 整数>
<简短评价>
```

不得改用 5 分制、百分制或把两个分数分别写成 `x/10`。证据只列最关键的 1-2 个路径或文档段落，不把报告写成代码索引。

等级定义：

- **BLOCKING**：错误所有权、平行 IR / registry / pipeline、内置与自定义分叉、端到端断链、公开契约与实现不一致。
- **WARNING**：不阻断当前边界，但影响下一能力轴、迁移质量或扩展体验。
- **INFO**：文档、可诊断性或长期质量建议。
- **ESCALATE_ALPHA**：修复必须净新增公开能力、公开组件、IR 形态、schema 字段或用户可见行为契约；Beta 不得实施。修改、重命名或移除既有契约仍按 Beta breaking 判定。

`beta-entry` 把 findings 转成候选 TODO，但不修改 roadmap 或产品代码；scope 由人工确认。`beta-exit` 只有无 BLOCKING / ESCALATE_ALPHA 才能 PASS。
