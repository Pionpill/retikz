# 重构流程

面向不新增公开能力的重构：搬迁、拆分、合并、重命名、依赖收敛、内部抽象调整、测试或类型结构整理。若需要新增 DSL / API / IR / schema / renderer 可见行为，停止并转 [alpha](../../flow/version/alpha.md) / [设计标准](../feature/architecture.md)；若来自 beta roadmap TODO，按 [beta](../../flow/version/beta.md) 对齐 scope。

## 启动确认

先按根规则判级：变量 / 私有命名和机械搬迁通常为小型，优化型重构通常为中型，改变功能结构、跨包架构或公开能力的功能型重构为大型。小型直接执行；中大型在动代码前一次确认计划、review、subagent 与 Git 权限，执行中不分别询问 plan review 和完工 review。

角色、授权及轮次按根指南与[常规评审](../../flow/review.md)；仅大型功能型重构读取 [长任务状态与恢复](../feature/SKILL.md#长任务状态与恢复)。

小型机械调整直接核对受影响行为并验证；中大型先定范围与等价基线，再按[评审重点](review.md)核查方案，实施后按[测试与验证](test.md)验收。只有获批的评审才调度 reviewer；不套用 Feature 门禁。

## Plan First

- 性能作为目标或验收条件时，按 [性能测试](../../test/performance/SKILL.md) 明确操作 owner、负载、预算、对照与运行授权范围，不以复杂度分析替代耗时收益证据。
- 中大型先写 plan，通常使用 `superpowers:writing-plans`；小型不强制临时 plan。
- plan 放 `.gitignore` 已覆盖的临时目录：`notes/plans/` 或就近 `**/_notes/plans/`，默认不 stage / commit。
- plan 至少写清：目标、非目标、文件 scope、分步策略、行为等价性、验证命令、回滚点、预期提交粒度。
- plan 自审与已授权整体与专项 reviewer 循环按 [常规评审](../../flow/review.md)，不另建 gate。

## 执行规则

- 集合处理遵循 [集合遍历](../feature/SKILL.md#集合遍历)：优先单次 `reduce` 或循环，消除可合并的连续筛选、映射与中间数组。
- 按已确认的规模与计划执行，仅在计划明确授权时分批提交。
- 发现必须改公开契约、文档可见行为或 roadmap 外目标时，halt 并请用户裁决是否换流。

## 完成标志

- 中大型 plan 已写入忽略目录并完成主 agent 自审或计划内整体与专项 reviewer 循环；小型任务已记录直接执行依据。
- 实现未超出 scope；若超出，已有用户裁决。
- 受影响验证通过或阻塞原因明确。
- 性能目标按 [性能测试](../../test/performance/SKILL.md) 汇报预算、累计收益与未解决项；职责或命名真源变化按 [规范同步](../feature/wrapup.md#规范同步) 收尾。
- Git 操作未超出任务开始时确认的权限；未经授权不 commit。
