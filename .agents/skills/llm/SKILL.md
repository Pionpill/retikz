---
name: llm
description: Use when matching GPT or Gemini to a Retikz task, orchestrating multi-agent staged collaboration (design, implementation, review, docs) and cross-LLM handoffs, selecting authorized workers or reviewers, or applying Gemini documentation rewrite rules.
---

# LLM 分工与选型

本技能帮助你按任务选择模型、分配已获授权的角色，并编排多 Agent 阶段协同。先看共用准则，再按需要读[多 Agent 阶段协同](collaboration.md)、[GPT](gpt/SKILL.md) 或 [Gemini](gemini/SKILL.md)。

## 按当前交付物选模型

按需求不确定性、决策代价、包边界和验证难度选主控，不按文件数分档。大型架构决策由 Astra / Sol 或 Carbon / Neon 主控；不因高档模型执行小任务而暂停。以下是 Retikz 的使用经验，不是厂商排名或价格承诺。

| 模型   | 优势与代价                                                              | 优先承担                                                                                                |
| ------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| GPT    | 思考全面，反复实现与验证时 token 性价比较高；解释容易把主结论埋在细节里 | 大型任务的计划、设计、核心实现、跨包集成；检查失败恢复与契约正确性。交付时先说决策、理由和验证结果      |
| Gemini | 通常能用读者容易理解的语言解释源码；多轮探索的 token 成本可能较高       | 代码理解、文档、JSDoc、命名优化、局部实现与可读性评审；识别过度防御时，指出上游保证与仍须保留的边界校验 |

- **任务不匹配**：当前阶段的主要交付物明显更适合另一模型时，说明具体收益，询问是否切换。不要因实现中顺带写注释等次要工作打断任务；不自动切换，用户选择继续后不为同一理由重复询问。
- **记录不匹配**：所选模型未收录，或实际模型 ID、档位、角色能力与本文或参考页不符时，指出“文档记录 / 当前实际”的差异，询问用户是否更新本 skill 或对应参考页。不猜测映射、不自行改文档；这不是要求用户换模型。
- **互补**：GPT 给出契约、实现与验证证据；Gemini 沿调用链检查命名、简化代码并面向读者解释。删一个 guard 需要指出哪一层已保证不变量；改变契约则交回主控裁决。单模型能完成就不增加交接。

## 依据与边界

[OpenAI 长任务实践](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex)建议用可验证的里程碑组织实现；[Google 提示指南](https://ai.google.dev/gemini-api/docs/prompting-strategies)建议给出明确上下文、任务和输出示例。交接时传递已确认的契约、目标读者和必要示例，而不是整段探索记录。

[Sol / Neon 同题实现](https://www.datacamp.com/blog/gemini-4-neon-vs-gpt-6-2-sol)中两者都实现了规则，Sol 使用的推理 tokens 更少；[开发者评审对照](https://www.huuhka.net/testing-gemini-4-neon-as-a-code-reviewer/)中，按发现总数和按实际修复的严重缺陷评价，结论并不相同。[Neon 档位实测](https://vulcanbench.com/benchmarks/swe-v4-gemini4-neon-v332.html)也未发现升档总能带来更多通过用例。按交付结果、迭代成本和评审目的选型；不把个别型号的结果推广到整个系列，不把 API 费用当订阅额度。

## 角色与委派

任务规模与授权由根 [AGENTS.md](../../../AGENTS.md) 和所属开发流程决定；单模型选型或写文档不启动委派。

一个任务只设一名主控，不为委派拆碎问题。角色、文件范围、轮次和升级路径以已批准计划为准；复杂问题转交诊断时，原主控保留集成与裁决职责。记录当轮实际模型 ID、实例与思考强度；所有模型调度默认显式使用 `high` 思考强度（Gemini 默认 `Neon` `high`），沿用用户指定档位，不静默替换。

主控负责 source of truth、计划、验收标准、任务拆分、依赖、集成验证与 finding 裁决。owning flow 允许主 agent 实现时，主控可以直接处理未委派文件。

只有已确认计划指定实现模型与职责时才调度 worker。给 worker 明确的输入、输出、文件所有权和依赖，并声明它不是仓库中唯一工作者，不得回滚或覆盖他人改动。worker 只完成分配的实现并报告改动文件、已知风险与待验证点，不运行 Oxlint、TypeScript 类型检查、测试或构建；这些命令由主控在整合该波改动后统一执行。依赖连续的步骤和返修优先复用原 worker；新 worker 只用于新的独立任务。

## 并发实现

详细 plan 中不存在任务依赖、文件所有权重叠、共享 barrel / manifest / lockfile / schema / registry / 生成产物写入时，才允许同一波并发 worker。任一共享写入都视为依赖边，相关任务串行或合并给一个 worker；不把共享集成文件留给主控作为并发补丁。

每波结束后由主控核对跨文件改动与所有权，并统一运行受影响范围的格式化、Oxlint、类型检查、测试和构建。冲突或共享状态污染使该波失效，后续改为串行。

评审使用已授权的独立角色，worker 不自动成为 reviewer；常规评审和同快照盲审分别按对应流程执行。需要将任务拆分为设计、实现、审阅、文档并启用跨 LLM 分工与互审时，读[多 Agent 阶段协同](collaboration.md)（全流程须先获用户确认；交由异源 LLM 处理的阶段，发起方不再调用同源 subagent）。
