# ADR 与镜像计划

## ADR 位置

新建 ADR 先确认主责 owner 与目标中版本；用户明确指定的目标优先，否则读取主责 package 当前 `package.json` 的 major / minor：

- **当期决策**：owner 下用 `v<major>.<minor>/<NNN>-<slug>.md`；版本目标另见同 owner 的 roadmap。alpha、beta、rc、patch 不另分目录。编号在本 owner 和中版本内从 `001` 递增，不重排、不复用；下一中版本可重新起号。
- **长期决策**：owner 下用 `settled/<topic>.md`；主题文件用英文 kebab-case 平铺，不设模块子目录，不编号、不按版本建档。正文说明原问题、设计目的、关键取舍与仍有效的行为边界；涉及契约时保留可在源码检索的类型、schema 或公开 API 名与职责，将关键名称列入 keywords，不复制字段表；跨模块按契约归属写一处，其他模块链接过去。
- 长期 ADR 末尾设 `## 历史记录`，每个发生实质变化的中版本一条，注明来源 owner、原 ADR 编号及合入或替代的原因，不复制旧正文。合入与退役按[发布准备](../../flow/publish/preparation.md)处理。

例如 Kernel 的当期决策是 `packages/kernel/_notes/decisions/v0.5/001-example.md`，长期主题是 `packages/kernel/_notes/decisions/settled/node-anchors.md`；有 family 的分组先在 decisions 下按 family 区分 owner。

其它分组沿用同形态。模板优先使用所属分组的 `_notes/decisions/_template.md`；该分组无模板时复用 Viz 的 family 模板，并按实际位置填写引用。Roadmap 不要求每个目标对应 ADR；新增长期决策才建 ADR，bugfix / 优化不为发包补造 ADR。创建当期 ADR 时同步创建镜像目录和简略 plan：

```text
packages/viz/_notes/decisions/chart/v0.1/001-example.md
-> packages/viz/_notes/plans/chart/v0.1/001-example/PLAN.md
```

`**/_notes/plans/` 由 `.gitignore` 覆盖；简略 plan 默认不 stage、不 commit。

## ADR 内容契约

### 检索元数据与读取顺序

- 正式 ADR 使用 YAML frontmatter：`description` 为 1–200 字符单行摘要，说明主题与必要边界；`keywords` 为顿号 `、` 分隔的 1–12 个短关键词，保持一行，优先中英文术语与真实公开名称。正文调整时同步维护，不写状态或发布结论。
- owner 和类型从路径推导；仅当期 ADR 有版本与编号，提案状态以正文为准，不复制字段或维护手写索引；元数据仅用于发现，不证明决策生效或实现完成。
- 先用 `pnpm adr:search <关键词...> --owner <owner> [--version v0.x]`；不指定版本时同时查当期与长期，版本筛选只查当期；多词全部命中，默认最多 10 条，`--limit` 上限 100，`--json` 返回结构化结果。
- 未命中先换同义词 / 公开名称或扩大范围，再用 `--body` 或 `rg` 补查正文。没有摘要命中不等于没有相关设计，不默认把所有 ADR 全文送入上下文。
- 命中后阅读全文并追踪前置、Superseded 与替代决策；历史 ADR 不自动过滤。实现、设计裁决与发布审计仍以相关全文和当前代码为依据。
- 新建、迁移或修改元数据后运行 `pnpm adr:search --check`；命令动态读文档，不生成重复索引。

### 正文

当期 ADR 至少包含：

1. 背景、目标和必须解决的问题。
2. 核心决策及不可让步的理由。
3. 基础数据结构、公开 DSL / API 或稳定跨层契约。逐项列明新增、变更、改名或删除的属性与 API：写准确名称和归属；属性注明类型、必填性与缺省语义，函数写完整签名；已有契约写清前后差异。示例不能替代声明，无需重列未变成员。
4. 用户可观察行为、默认值、失败语义和兼容性。

理解核心决策所必需的跨包接口或依赖方向可以写入相关决策段，但 ADR 不另设功能与包边界、能力完备性检查、同类设计验证、被否决方案、测试策略摘要或不在本 ADR 范围章节。

ADR 不得写：

- 具体源文件、测试文件、文档文件白名单。
- 私有函数、helper、class、内部模块名或临时类型名。
- 逐步业务逻辑、算法施工顺序、object spread / merge 等实现过程。
- 测试标题、逐项 case、测试路径、验证命令或覆盖率 checklist。
- commit 切分、执行 checklist、review prompt、轮次状态和临时裁决。
- 功能与包边界、能力完备性检查、同类设计验证、被否决方案、测试策略摘要和不在本 ADR 范围等设计检查材料；它们进入同步创建的简略 plan。
- “实现后再删除 / 压缩”的临时段或只存在于 Git 历史的施工全文。

Schema 或数据结构只有在它是基础公开契约、跨包接口或非法状态边界时进入 ADR；文件位置、Zod 拼装方式、private intermediate 和逐字段操作进入 plan。

新增或修改 authoring API 时，ADR 必须说明 React 与 Vanilla 是否表达同一契约；某套不适用时写明理由。

## 简略 plan

ADR 草拟时同步创建镜像 `PLAN.md`，至少包含：

- ADR 路径、目标与非目标。
- 功能与包边界。
- 能力完备性检查及明确结论。
- 同类设计验证。
- 被否决方案。
- 测试策略摘要。
- ADR 人工确认后需要补齐的实施信息。

这些检查必须真实执行并保留结论，不能因 ADR 变短而省略。简略 plan 可以引用当前代码和外部资料，但不必提前冻结文件清单、任务顺序、验证命令或 commit；这些内容在 ADR 确认后细化。

## Architecture Gate

草案与简略 plan 完成后，按 [完备性检查标准](architecture.md#能力完备审计) 的 adr-gate rubric 核对；常规评审按 [单 reviewer 循环](../../flow/review.md)。公开契约 finding 修 ADR，设计检查 finding 修 plan。Gate PASS 后等待明确实施授权，不把通过当作批准。

## Implementation plan 细化

人工明确接受设计时将 ADR 标为 `Accepted`；明确批准执行也包含接受设计，但单独接受设计不授权实现。Accepted 不代表实现完成；实现进度由 plan / 任务证据跟踪，roadmap 只概览重点功能，发布事实由 changelog、tag 与 registry 核验。获准实施后，重新阅读全文 ADR 与简略 plan，并在同一镜像目录细化 `PLAN.md`、创建其它执行产物：

```text
packages/viz/_notes/decisions/chart/v0.1/001-example.md
-> packages/viz/_notes/plans/chart/v0.1/001-example/
   PLAN.md
   TEST_CONTRACT.md
   TASK_STATE.md      # 长任务需要
   REVIEW.md          # 记录 Plan Gate 轮次摘要
```

细化后的 `PLAN.md` 在原有设计检查结论上补充：当前代码基线、文件 scope、基础契约到代码的映射、业务逻辑与任务顺序、docs / changelog、验证命令、commit 边界、风险与回滚。详细测试矩阵由 [功能测试](../../test/feature/SKILL.md) 写入同目录 `TEST_CONTRACT.md`。

Plan 可以细化实现，不能改变 ADR 的公开契约、所有权和功能边界；发现冲突时停止 plan，回到 ADR 修订和 Architecture Gate。

Plan 写完后必须完成 Plan Gate；由已授权的独立 reviewer 核对计划和测试矩阵，主控裁决。通过前不得修改产品代码，具体编排由 [alpha](../../flow/version/alpha.md) 负责。
