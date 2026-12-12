---
name: flow
description: Use for Retikz Alpha, Beta, and RC development workflows, authorized multi-model reviews, and alpha, beta, rc, or stable npm release status, preparation, verification, and publishing, formatting repository commit messages, or planning Git worktree use.
---

# 版本开发与发布流程

本技能说明如何推进 Alpha、Beta 和 RC，以及如何核对版本、准备并执行发包。阶段开发与实际发布分别选读，发包不是 RC 后的第四个阶段。

先按根 AGENTS 判断任务规模与授权，不按文件数或版本名自动升级。普通局部 bugfix / 文档改动按对应任务执行，不为套流程补造 ADR。

| 阶段    | 范围                                               | 必读                         |
| ------- | -------------------------------------------------- | ---------------------------- |
| Alpha   | 新公开能力、ADR 设计或执行                         | [Alpha](version/alpha.md)    |
| Beta    | 已有能力的优化、重构、质量 TODO；可有获批 breaking | [Beta](version/beta.md)      |
| RC      | API 冻结后的兼容修复、文档和安装验收               | [RC](version/rc.md)          |
| Publish | 核对版本或 tag、准备或执行任一阶段的发包           | [发包流程](publish/SKILL.md) |

- 设计获准不等于实施获准；Accepted 只表示接受决策，不表示实现或发布完成。
- 新能力不混入 Beta，破坏性调整不混入 RC；需要改变阶段或范围时先交人工。
- 完整计划授权后连续执行，未授权 subagent / commit / push / tag / publish 不随流程自动获得。
- 大型任务另外使用 [长任务状态](../develop/feature/SKILL.md#长任务状态与恢复)；大型任务默认建议同时开启代码范式与性能 reviewer；常规评审按 [整体与专项 reviewer 规则](review.md)，多模型评审仍独立授权。
- 任一阶段需核对版本或 tag、准备或执行 alpha / beta / rc / stable 发包时，读[发包流程](publish/SKILL.md)。只查状态时停在只读核对；进入版本阶段不等于获准发布。

已授权的大型任务最终同快照盲审，或用户明确要求对固定材料独立多实例交叉验证时，读[多模型交叉评审](cross-review.md)；可独立使用，不要求先进入版本阶段，也不替代常规专项分审。将任务拆分为设计、实现、审阅、文档并启用跨 LLM 阶段分工与互审时，读[多 Agent 阶段协同](../llm/collaboration.md)，同样须先获用户确认。

需要隔离工作区时，先读 [Worktree 使用规则](worktree.md)。

普通提交与发布提交共用[提交规范与开发者身份](commit.md)；操作授权以根指南为准。
