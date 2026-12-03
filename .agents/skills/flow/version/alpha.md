# Alpha ADR 流程

设计任务只覆盖 ADR 与同步简略 plan；交付后等待明确实施授权。人工接受设计或批准执行时置为 Accepted。执行 ADR 按大型任务计划推进，设计内容和产物位置由 [设计标准](../../develop/feature/architecture.md) 负责。

## 阶段与门槛

| 阶段     | 使用入口                                                                                                     | 出口                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| 设计     | [架构设计](../../develop/feature/architecture.md) + [独立设计门禁](../../develop/feature/review.md#adr-gate) | 长期 ADR、简略 PLAN；Architecture Gate PASS             |
| 实施准备 | [计划细化](../../develop/feature/adr.md) + [测试策略](../../develop/feature/test.md)                         | reviewed PLAN、TEST_CONTRACT；Plan Gate PASS 且实施获准 |
| 实现     | [实现标准](../../develop/feature/SKILL.md#实施)                                                              | 按风险选择 Spec-First，受影响验证通过                   |
| 自测     | [对抗性验证](../../test/feature/SKILL.md#缺陷挖掘与对抗测试)的 Alpha 模式                                    | red/yellow 的 adversarial BLOCKING 清空，green 可跳过   |
| 文档     | docs                                                                                                         | 公开行为 zh/en、demo、API 与实现一致                    |
| 实现验收 | [独立核对实现与测试](../../develop/feature/review.md#实现与测试验收)                                         | 漏项已补齐或有明确裁决                                  |
| 收尾     | [收尾标准](../../develop/feature/wrapup.md)                                                                  | 契约对账、changelog、plan 完成证据                      |

## Plan Gate

ADR、PLAN、TEST_CONTRACT 和 HEAD 必须对应同一快照；按[计划与测试门禁](../../develop/feature/review.md#计划与测试门禁)独立评审通过且获得实施授权后，方可修改产品代码。设计门禁通过不代替计划门禁。

## 风险等级

实施路径和跨级判定见[Feature 风险分级](../../develop/feature/SKILL.md#判级)；Alpha 以该等级确定上表自测出口，范围升级时重新对齐计划。

## 偏差与结束

文件、私有逻辑、测试或命令变化更新 plan；超出授权范围先确认。公开契约、默认/失败语义与能力边界变化不得用实现便利反向改 ADR。

大型任务按[长任务状态与恢复](../../develop/feature/SKILL.md#长任务状态与恢复)记录状态；最终整体检查只执行计划已声明的主 agent 自审或多模型交叉评审。同一步连续三轮验证失败，或 Contract Auditor 一轮修订仍无法对齐，停止并报告证据。

完工证据写 plan；roadmap 只概览重点功能。文档不是可选项，完工汇报包含页面与访问路由。
