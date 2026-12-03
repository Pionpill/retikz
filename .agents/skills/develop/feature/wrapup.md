# 收尾

把已实现、已测试、已文档化的改动封口：changelog、对账、人工确认与 plan 完成证据。commit / push / publish 仍按根 AGENTS 的当次授权规则。

## 输入

- alpha：状态为 `Accepted` 的 ADR、实现 / 测试 / 文档 diff、Bug Hunter 结果。
- alpha 镜像 `PLAN.md`、`TEST_CONTRACT.md`、`TASK_STATE.md` / `REVIEW.md`。
- beta：已完成的实施 plan TODO、diff、计划内评估结果。
- 文档页和 demo 路径。

## Changelog

用户可见改动起草 `apps/docs/src/modules/docs/data/changelog/` 中的对应 release 数据文件 条目，zh / en 同步。changelog 是数据驱动；不要维护旧的 changelog MDX 页面。

写法按 [发布准备](../../flow/publish/preparation.md) 与当前 changelog 数据结构；若该 skill 与 `types.ts` 不一致，以源码类型为准。

internal-only 改动通常不写 changelog；breaking 必写迁移说明。

## Contract Auditor

Alpha 红黄改动做第二关对账。由已授权的独立 reviewer 核对实现与测试证据，主控裁决；复用实现验收证据，不因此增加轮次。Contract Auditor 本身不启动多模型交叉评审；大型任务最终整体交叉评审按已确认计划执行，并按[长任务标准](SKILL.md#长任务状态与恢复)记录状态。目标不是找代码 bug，而是检查六方一致：

1. ADR 承诺。
2. reviewed `PLAN.md` 与执行偏差。
3. 测试契约矩阵及每行的具名证据。
4. changelog 草稿。
5. docs mdx + demo。
6. 实际代码 + 测试。

输入包含 ADR、plan、测试契约矩阵、changelog 草稿、commit / diff、相关 docs、schema / public API / tests diff。使用 reviewer 时记录实际模型、固定快照和计划循环上限，不追加第二个 reviewer。

结果处理：

| 结果     | 处理                                                                 |
| -------- | -------------------------------------------------------------------- |
| BLOCKING | 修 ADR / changelog / docs / 实现中真正不一致的一方；修完重跑 Auditor |
| WARNING  | 本轮修或登记 backlog，由人工裁决                                     |
| INFO     | 可并入 changelog 措辞                                                |

Contract 偏差通常涉及承诺取舍；1 轮后仍不一致时，halt 给人工，不让 AI 自行调和。

## ADR 长期一致性

逐篇按 [长期一致性检查](wrapup.md#adr-长期一致性) 核对；发布审计复用同一标准，不只检查状态。

## 规范同步

包职责、阶段或命名真源变更时，沿引用链核对相关 architecture notes、就近 `AGENTS.md` 与 skill；删除失效规则或标记历史，不并存相互矛盾的现行要求。规则在 owner 文档维护，流程入口只引用，不复制第二套词表或目录模板。

性能目标按 [性能测试](../../test/performance/SKILL.md) 核对功能正确性、预算状态、相对收益、累计 P50、未解决项与基线实际状态；没有测量或条件不可比时明确缺口，不以功能测试通过代替性能验收，不自动更新基线。

## 人工确认后落盘

人工接受设计或执行批准时已经记录 Accepted；收尾不把决策状态当作实现或发布状态，只更新最终摘要、plan 进度与 changelog：

- alpha：逐段审计 ADR 与最终行为一致性，补完工摘要；实施任务在镜像 plan 记录完成证据；用户可见改动写入待发布 changelog，不提前指定 alpha 批次。
- beta：实施 plan 的 TODO 标完成，获准提交后记录真实 commit；breaking / visible 按需写 changelog，不改 ADR 状态。
- 仅当重点功能、目标或必要依赖发生获批变化时，按 [设计标准](architecture.md) 更新 roadmap；不追加完工记录、ADR 摘要或发布日志。

这些文件可按逻辑分块提交。每块提交前展示文件清单和建议 message；没有当前对话授权不提交。

## 不发布

本 skill 不执行 npm publish、tag 或 push。需要发版时另走 [发包流程](../../flow/publish/SKILL.md)。

## 完成标志

- changelog、ADR 契约与 plan 完成证据和实际行为一致。
- ADR 始终保持长期功能与架构记录，不含只服务执行的临时材料。
- 镜像 plan、测试矩阵、状态与 review 记录保持 ignored，未被误提交。
- Contract Auditor BLOCKING 清空或人工明确裁决。
- 人工 ack 已记录在对话中。
- 如获授权，相关提交已按根 AGENTS 粒度完成；否则工作区改动清楚可 review。

## ADR 长期一致性

ADR 从 Proposed 起就应是长期功能与架构记录，不采用“先提交施工蓝图、发布前再清理”的工作方式。执行批准时已转为 Accepted；收尾仍必须逐段执行压缩审计，确保最终文本只保留长期决策：

- 对账 ADR 的核心决策、基础数据结构 / 公开契约、默认 / 失败语义与兼容性，以及 reviewed plan 的功能边界和架构检查是否与最终实现一致。
- 补充简短最终实现摘要与真实遗留风险；不写具体文件、私有命名、业务步骤、验证过程、测试 case、命令或 commit 历史。
- 接受设计或批准执行时，`Proposed` -> `Accepted` 必须在同一改动中删除、压缩或迁出非长期内容，不得只更新状态；仍服务执行的材料进入 ignored plan，其余直接删除
- 若发现待执行 ADR 已混入设计检查或施工细节，把仍服务当前执行的内容迁回镜像 plan 后再更新状态；不要把膨胀全文保存在 Proposed commit 或等待发布阶段清理。审计历史 Accepted ADR 时，若 ignored plan 已丢失，只清除或重述不属于长期契约的内容，不要求从 git 历史复原临时执行材料。
- 若最终行为改变了公开契约、能力归属或功能边界，不能用收尾摘要掩盖；回到 ADR 修订、Architecture Gate 和必要的 Plan Gate。
- plan、测试矩阵、状态与 review 记录始终 ignored，不因 ADR Accepted 而提交。
