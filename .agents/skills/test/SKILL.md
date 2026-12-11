---
name: test
description: Use for Retikz functional and regression tests, behavior contract matrices, adversarial cases, package performance benchmarks, Schema LLM evaluations, CLI agent task authoring and integration evaluations, and read-only test suite reviews.
---

# 测试任务索引

本技能指导如何选择证据、编写与验证用例，以及审查已有测试是否值得保留。按当前要回答的问题选读，不把各分支当作连续步骤。

| 当前目标                                            | 入口                             |
| --------------------------------------------------- | -------------------------------- |
| 验证功能、补回归、用反例探查契约或设计 ADR 测试矩阵 | [功能测试](feature/SKILL.md)     |
| 设计基准、测量性能、诊断瓶颈或执行获准的优化        | [性能测试](performance/SKILL.md) |
| 评估模型对公开 Schema 的理解与生成结果              | [语义评测](eval/SKILL.md)        |
| 从安装包盲测 agent、编写包级任务或诊断 CLI 调用轨迹 | [CLI 集成测评](task/SKILL.md)    |
| 审查已有测试的断言、重复、时效与去留                | [测试资产评审](review/SKILL.md)  |

“跑测试”默认只运行受影响的功能用例。性能、压力、基准和 LLM 评测按[根指南](../../../AGENTS.md)单独授权；获准测量不等于获准优化，测试资产评审也不自动修改用例。

重构拍平目录模块（如 `foo/index.ts` → `foo.ts`）或移动源码后，若启用 `fsModuleCache: true` 的包报旧路径 `Cannot find module`，运行 `vitest run --no-fsModuleCache` 绕过陈旧模块解析缓存。
