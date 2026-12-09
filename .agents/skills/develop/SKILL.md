---
name: develop
description: Use for Retikz development activity standards and acceptance criteria when designing an architecture, roadmap or ADR, checking capability completeness, implementing an approved contract, refactoring, closing out completed work, or tracking and resuming approved long-running tasks.
---

# 开发任务索引

本技能说明 Retikz 开发任务怎么做、怎样验收：新功能从设计和契约出发，重构与优化则以保持既有行为为准。按当前目标选择下表中的入口。

| 当前目标                                       | 从这里开始                                                                                     |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 新增特性或改变公开行为                         | [Feature：设计到验收](feature/SKILL.md)；仅请求设计时止于设计交付                              |
| 重构、代码简化或性能优化，保持既有行为         | [Refactor：按体量选路径](refactor/SKILL.md)                                                    |
| 维护版本方向或登记未排期事项                   | [Roadmap](reference/roadmap.md) 或 [TODO](reference/todo.md)，不启动实施流程                   |
| 仅恢复获批长任务，或执行明确获准的自动性能优化 | [长任务状态与恢复](feature/SKILL.md#长任务状态与恢复)，不因此启动 Feature 流程                 |
| Beta 里程碑能力盘点                            | [代码完备审计](feature/architecture.md#代码完备审计)，按 [版本流程](../flow/SKILL.md) 确定时机 |

## 计划归档

临时 plan 放在已忽略的 `notes/plans/` 或就近的 `_notes/plans/`，默认不 stage / commit。同一任务会产出多个计划文档时，从一开始就建 `<task>/` 子目录集中存放，不平铺在 `plans/` 下；ADR 任务沿用已有镜像目录。
