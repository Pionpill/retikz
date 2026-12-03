---
name: module-review
description: Use for read-only reviews of a Retikz package, package group, or all packages for code quality, ownership, JSDoc, documentation coverage, or capability completeness, including full coverage with finding-by-finding adjudication.
---

# 模块审查

审查已有实现，交付有证据的分级发现与建议；不改产品代码、文档或 roadmap，不提交。Beta 可据此挑选 TODO；其他版本注明通道，仅作整理参考。

## 选择范围和内容

先选一个范围，再按用户目标选一个或多个内容维度，只读命中的参考页。范围决定从哪里取证，不自动扩大审查内容；用户点名的维度优先于默认重点。

| 检查对象                                    | 默认重点                             |
| ------------------------------------------- | ------------------------------------ |
| [单包或包内子系统](references/package.md)   | 从真实入口检查实现质量与回归保障     |
| [一个分组的全部包](references/group.md)     | 核对组内职责划分、接口交接与依赖方向 |
| [全部 packages](references/all-packages.md) | 比较跨组职能边界及同类契约的一致性   |

| 审查内容                                            | 要回答的问题                                     |
| --------------------------------------------------- | ------------------------------------------------ |
| [代码质量](references/code-quality.md)              | 行为是否正确，有无多余状态、重复校验或计算？     |
| [职责与公开边界](references/ownership.md)           | 谁定义、实现、适配与消费？公开面是否符合包使命？ |
| [JSDoc](references/jsdoc.md)                        | 公开声明处的说明是否准确、足以指导调用？         |
| [文档全面性](references/docs-coverage.md)           | 已有能力能否被用户找到、学会并正确使用？         |
| [能力完备性](references/capability-completeness.md) | 已承诺的能力是否真正贯通到可观察结果？           |

## 按重点分审，再汇总

不论审单包、分组还是全部包，每个选定重点分配一名独立 subagent，在同一快照和范围内只审自己的重点；不按包拆人。只有一个重点时也由一名专项 subagent 审查。所有专项结果收齐后，由未承担专项的总审者核对覆盖、去重并逐条裁决，形成一份总报告。执行细则见[覆盖与裁决](references/coverage-and-adjudication.md)。

主控在计划中列明重点与人员对应关系、模型、波次和总审安排；未经授权不启动 subagent，也不把单人自审当作已完成模块分审。

## 取证与交付

1. 明确纳入和排除的包、路径及维度，读取根与就近 AGENTS，记录 `git rev-parse HEAD` 和 `git status --short`。按[任务规模与执行策略](../../../AGENTS.md#任务规模与执行策略)对齐筛查或细读粒度；分审不意味着扩大范围或逐行细读。
2. 从声明追到实现、调用方及必要测试。记录稳定编号、位置、触发条件、成因、影响和建议；跨包线索不自动扩展范围。区分筛查候选、静态确认和运行证据；零引用、关键词命中或缺少测试不能单独证明缺陷。
3. 分别判断严重度（BLOCKING：真实缺陷、非法状态或阻碍设计收敛；WARNING：维护或一致性风险；INFO：低优先建议或值得保留的模式）与修复影响（internal / visible / breaking）。按[报告格式](references/report.md)记录实际覆盖和盲区，空类别不凑数；结束时对照工作区基线。
4. 测试资产去留用 [test-review](../test-review/SKILL.md)；需构造反例时建议 [cross-test](../cross-test/SKILL.md)；固定快照的多模型交叉验证用 [cross-review](../cross-review/SKILL.md)。建议后续验证不等于授权本次执行。
