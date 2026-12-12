# 功能独立评审

三个正式检查点均由独立于对应方案或实现作者的只读 subagent 审查固定快照，主控提供输入、据证裁决并组织修订。事先确认 reviewer、时点、轮次和授权；未获授权或缺少独立结论时标记门禁未完成，不能用主控自审替代。不要求每份文件单派人员，也不自动启动同快照多实例交叉评审。启用经用户确认的[多 Agent 阶段协同](../../llm/collaboration.md)时，设计门禁与实现验收可交由另一模型族承担（审阅方可按计划派自身专项 subagent），发起方不再重复派同源 subagent。

## `adr-gate`

### 输入要求

- 读取完整待审 ADR（Proposed，或获批设计的修订），检查核心决策、基础数据结构 / 公开契约、行为与失败语义；Accepted 不代替本轮证据或实现授权。
- 读取同步简略 `PLAN.md`，检查目标与非目标、功能与包边界、能力完备性、同类设计、被否决方案和测试策略摘要。
- 对照当前代码判断 ADR 是否复用既有机制；尚未实现不妨碍设计门禁。
- 调用方提供固定快照和当前检查轮次；由获批的独立 reviewer 审查，记录其实际模型与循环上限。

### Gate 重点

- Schema 原子化须附全包定义 / 消费矩阵、同义与非同义反例、原子 owner 及默认 / refinement / 开放扩展边界；不能仅按重复次数或对象字段相似度批准下沉。整体抽象规则见[原子设计](../../../../notes/architecture/atomic-contract-design.md#整体-review-与抽象门禁)
- 简略 plan 必须选择明确结论：组合、扩展当前域、下沉、上移、不支持或延期。
- 新增开放语义时，ADR 冻结必要公开 contract；简略 plan 验证内置与自定义同路的 define-registry 链路。能力天然闭合时，理由记录在 plan。
- 基础数据结构、公开契约、默认 / 失败语义和跨包接口必须足以冻结功能，不能让 plan 或 implementer 再决定所有权或公开字段。
- 发现需要另一个能力域先补底座时，当前 ADR 不得用局部 adapter / renderer patch 绕过。
- 简略 plan 必须保留测试策略摘要，说明需要哪些证据层和关键不变量；具体 case、文件、路径、命令和数量在 ADR 确认后进入细化 plan / `TEST_CONTRACT.md`，不是当前 Gate 缺失项。
- Gate 不得要求 ADR 增加文件 scope、private helper、业务逻辑步骤、Zod 拼装、测试 case、验证命令、commit 切分或 review 过程。
- Gate finding 必须写入正确真源：公开契约、默认 / 失败语义和 breaking 行为属于 ADR；设计检查与实施准备属于 plan。

### 输出契约

只返回以下结构，不创建报告文件：

```md
ReviewerVerdict: REVIEWER_PASS | BLOCKED
Round: <current>/<plan-limit>
Reviewer: <actual-model>
Snapshot: HEAD=<sha>; ADR=<path-and-content-version>; PLAN=<path-and-content-version>

## BLOCKING

- ID：AG-<序号>
  检查轴：<共同检查矩阵中的一项>
  问题：<会导致错误实现或边界破坏的具体事实>
  证据：<ADR / plan 段落 + 1-2 个当前代码 / 契约路径>
  必须修订：<明确应修订 ADR 还是 plan；实现细节留在 plan>

## WARNING

- ID：AW-<序号>
  风险：<非阻断但必须处置的风险>
  处置：修订正确真源 | 镜像 plan 已记录可验证的人工裁决

## INFO

- <可选建议>
```

单个评审员无 BLOCKING，且每个 WARNING 已修复或在镜像 plan 中记录可验证的人工裁决时可以返回 `REVIEWER_PASS`。该值只表示 reviewer 输出合格；Architecture Gate 的 `GateVerdict: PASS` 由主 agent 结合固定快照、rubric 和独立 reviewer 结果裁决。时间压力、已有实现、用户离线或“后续再补”都不能降低 finding 等级。

## 计划与测试门禁

实施前独立核对同版 ADR、细化计划和测试矩阵：每项行为是否有可区分正确与错误实现的断言？输入边界、失败路径、跨层消费和专项测试适用性是否交代？核对文件范围、依赖顺序、文档、验证命令、提交边界、风险与回滚是否可执行；只变实施细节时更新计划，改变公开契约或能力边界时退回设计门禁。列出漏项及最低补测层，按[Alpha Plan Gate](../../flow/version/alpha.md#plan-gate)裁决；通过不代替实施授权。

## 实现与测试验收

将实际 diff、调用入口、测试断言和运行结果与已批准矩阵逐项对账。指出漏实现、测试未触达的分支、无效断言与未运行项；由实施方补齐获准范围并给出新证据。保留阻断项与最终裁决，不以测试全绿或覆盖率代替行为证据。
