# 常规单轮评审

用于计划、实现、阶段性 diff 和收尾；不是 cross-review。

需要用户确认时，按[全仓执行策略](../../../../AGENTS.md#任务规模与执行策略)说明检查粒度、覆盖范围及建议。

1. 主 agent 先自审固定材料。只有计划已授权时使用只读 reviewer，提供 scope、HEAD/内容版本、适用规则与验证证据；未提交内容也须固定版本，HEAD 不能代替工作区快照。
2. reviewer 输出位置、事实、成因、影响和建议，按 BLOCKING / WARNING / INFO 分级；不改仓库，不自行扩大范围。
3. 主 agent 汇总、去重并核实 finding，集中修订获准范围并验证；修订后由主 agent 自审和验证，不再调度 reviewer 复核。
4. 无 BLOCKING 且 WARNING 已修复或有可验证裁决时结束。默认仅一轮，不自动追加复审；修订验证后仍有阻断、快照漂移、无法裁决或需要扩大 scope 时停止交人工。

未授权 reviewer 时只做主 agent 自审，不将其称为独立评审。命名按 standard-name、分层按 standard-structure 的适用 references，不复制检查表。评审通过不提供 Git 或发布权限。

## 角色与授权

- 保留一个整体 reviewer 的原有职责与检查时点，负责功能、契约、异常路径、回归及集成风险；专项结论由主 agent 汇总，不替代整体 review 或最终 cross-review。
- 大型任务的执行计划默认同时列出[代码范式 reviewer](review-code-paradigm.md) 和[性能 reviewer](review-performance.md)，各一名，主动建议用户开启；确实不适用时在计划中说明原因。中小型任务默认不启用、不例行询问；有具体专项需求时再提议。
- 两个专项角色均须用户批准后才能启动；默认纳入计划不等于自动授权。计划写明实际模型、角色、数量、串并行方式、检查时点和循环上限；执行中新增角色须先获批。
- 专项 review 默认在实现收敛后集中执行，不按阶段或 commit 重复启动。默认串行，各角色独立形成结论；每轮使用同一候选快照，主 agent 收齐结果后统一修订。
- 各角色只评审一轮；额外评审须用户单独要求，不因拆成专项增加轮数；不因专项 review 自动加载长任务流程。角色与模型映射见 [gpt-develop-flow](../../gpt-develop-flow/SKILL.md) 或 [gemini-develop-flow](../../gemini-develop-flow/SKILL.md)；模型不可用时先按计划的获批降级策略处理，不静默替换。

需要留档时，结果写入调用方 ignored PLAN/REVIEW 或 notes/reports；不为每次局部自审创建报告。
