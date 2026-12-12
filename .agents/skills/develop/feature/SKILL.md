# 新功能与能力变更

先明确目标、非目标、目标读者或调用方以及可观察结果。只要设计时止于设计交付，不把完整路径视为实施授权。

| 顺序 | 当前读什么                                                          | 何时继续                                       |
| ---- | ------------------------------------------------------------------- | ---------------------------------------------- |
| 1    | [架构与完备性](architecture.md)                                     | 明确能力归属、适用的领域架构依据及最小闭环     |
| 2    | [ADR 与镜像计划](adr.md)，再读[设计门禁](review.md#adr-gate)        | 契约与简略计划通过独立评审，交人工决定是否实施 |
| 3    | [测试策略](test.md)，再读[计划与测试门禁](review.md#计划与测试门禁) | 计划、测试矩阵和授权范围就绪才改产品代码       |
| 4    | 本页「实施」                                                        | 按风险选择 Spec-First 或常规路径，保留验证证据 |
| 5    | [实现与测试验收](review.md#实现与测试验收)                          | 核对真实行为与覆盖缺口，完成必要补测           |
| 6    | [收尾](wrapup.md)                                                   | 对账实现、文档与 ADR，记录完成证据，不自动发布 |

获批的大型任务从开始执行起使用本页「长任务状态与恢复」，跨阶段维护同一份状态。获用户确认按设计 / 实现 / 审阅 / 文档启用跨 LLM 阶段协同与互审时，同时遵循[多 Agent 阶段协同](../../llm/collaboration.md)。

## 实施

把 reviewed implementation plan 或 Beta TODO 落到代码和测试。Alpha ADR 负责长期功能契约，镜像 plan 负责文件、逻辑、测试和执行细节；红色改动走 Spec-First，黄色按规模决定，绿色直接实现。

## 必读

- 根 `AGENTS.md` 与就近 `AGENTS.md`。
- 编写测试前读 [单元测试编写与 Review 规范](../../test/feature/unit-tests.md)，先区分正式契约与当轮临时验证，Spec-First 不自动要求永久保留所有 case。
- Alpha 必须阅读全文 ADR、镜像 `PLAN.md`、`TEST_CONTRACT.md` 与适用 `TASK_STATE.md` / `REVIEW.md`。
- 涉及 schema / contract / providers / pipeline / compile 时，按 [分层规范](../../standard/layers/SKILL.md) 分流读取对应层级 references。
- beta TODO 由 [beta](../../flow/version/beta.md) 调用本 skill 时，以 [beta](../../flow/version/beta.md) 的简化规则覆盖本阶段的 Spec-First 要求。

## 输入

- alpha：状态为 `Accepted` 的长期 ADR；人工执行批准时已完成接受，Architecture Gate 与 Plan Gate 已 PASS，镜像 `PLAN.md` / `TEST_CONTRACT.md` 完整且可未提交。
- beta：已登记在 ignored 实施 plan 的获批 TODO，scope 与预估 level 已明确。
- 当前受影响文件、已有测试、相关 docs 页面。

## 判级

按已评审计划的语义和受影响面判级；跨级取最高级，不按文件名或是否涉及 docs UI 判级。

- **red**：IR schema、public API、compile 核心、包公共入口等，强制 Spec-First。
- **yellow**：adapter / parser / renderer 接线或中风险 contract / provider / pipeline 行为，按风险和 step 数决定是否 Spec-First。
- **green**：纯文档、注释、配置或测试整理，直接实现。

## Spec-First 路径

### Spec Writer

先写 schema stub 与测试，不写实现。输入给长期 ADR、reviewed `PLAN.md`、`TEST_CONTRACT.md`、相关 schema、少量必要测试样例和适用 AGENTS / standard skill 规则。

产物要求：

- 公开字段、类型、默认值与 ADR 的基础契约一致；文件位置、Zod 拼装和 describe 等实施细节与 plan 一致。发现 ADR、plan 或当前权威契约冲突时 halt。
- 测试复用或补齐矩阵中的独立失效模式；JSON 往返、自定义校验、adapter parity、跨层组合或 docs 路径按真实语义选择，不机械复测第三方声明。
- 不读或改 compile / adapter 实现。
- 测试此时可以失败；这是实现未完成的预期。

主 AI 审查 spec 产物后，再进入实现。未经用户授权不 commit；若授权，spec commit 可包含预期失败的正式测试，临时 case 仍留在 ignored scratch。

### Implementer

实现任务只负责让 spec 测试通过。

- 不擅改 spec 测试、基础契约、plan 已冻结的 schema 映射或 describe；认为 spec 错时 halt 报告。
- 为矩阵每行映射具名测试或可复用的既有测试；认为行为、不变量或反例需要变化时 halt，请人工更新设计。
- 不用 `as any`、`@ts-ignore`、跳测、粗暴 lint disable 绕过问题。
- 每个 plan task 或 Beta TODO 子任务保持可 review 的提交粒度。
- 不因 ADR / plan 未提交而扩大 scope。文件、私有逻辑、测试点或命令变化先更新 plan；公开契约、能力归属或功能边界变化必须 halt，回到 ADR 与 Architecture Gate。
- 已授权 subagent 的文件所有权、交接与集中验证按 `llm`；未授权时由主 agent 执行。
- 主 agent 直接实现时，按根 AGENTS 运行受影响包 `oxlint --fix`、`tsc --noEmit` 和必要 vitest。
- 连续 3 轮修不动同一 step，halt 并报告失败 case、错误日志和判断。

## 常规路径

黄色轻量改动或绿色改动可由主 AI 直接实现，但仍遵守：

- 行为变化需要测试；bug fix 先写能复现的失败测试。
- 为行为变化补齐镜像 plan 内的测试契约矩阵，不能用覆盖率或私有实现断言代替。
- 用户可见改动同步 docs。
- React / Vanilla 或 plot-react / plot-vanilla authoring 面对等检查；只做一套时说明原因。

## 按需执行

- 性能目标按 [性能测试](../../test/performance/SKILL.md) 执行已授权的测量与优化闭环；功能正确性、消费预算与相对收益分别举证，未测量时不宣称提速。
- 仅供失败、回退或缓存未命中分支使用的错误对象、诊断序列化和昂贵计算，放进对应分支；函数实参会提前求值，`assert(valid, makeError())` 不会延迟创建错误。只有被调契约支持时才传 factory；React 昂贵初始状态使用惰性 initializer。
- 调整执行顺序必须保留必要校验、异常语义、副作用顺序和资源 / 事务所有权；缓存键与输入快照是否可跳过须先核实失效契约，不机械包装所有函数或引入缓存。

## 集合遍历

- 可合并的筛选、映射与聚合优先使用一次 `reduce` 或循环完成，避免连续 `filter().map()` 等操作造成多次遍历和中间数组分配；单独的 `filter` / `map` 按语义使用。
- 聚合多个结果时共用一次遍历；累加器在本次遍历内原地更新，不在每轮通过对象 / 数组展开复制，也不改写输入数据。求最大值等聚合避免先生成数组再展开传给 `Math.max`。

## 完成标志

- ADR 功能边界和 reviewed plan / TODO scope 内代码已实现。
- Alpha 的 plan、测试契约与任务状态已按真实执行更新，未把施工细节回写 ADR。
- 相关测试、lint、类型检查通过，或阻塞原因已明确报告。
- 用户可见改动已有 docs 同步计划或已按 `docs` 完成同步。
- Review、subagent 和循环次数按任务开始时确认的执行计划完成；实现结束后不临时追加询问。小型任务默认由主 agent 自审。
- 未经当前对话授权不 commit / push / publish。

## 长任务状态与恢复

用于执行计划获批的大型任务，或按 [性能测试](../../test/performance/SKILL.md) 明确获准的自动性能优化；后者不因此升级任务规模或获得多 agent / Git 授权。多文件、多步骤或多个 commit 本身不构成触发理由。规模、授权与 Git 边界以根 AGENTS 为准，开发阶段流程读 [flow](../../flow/SKILL.md)；本入口只负责执行状态。

需要用户确认时，按[全仓执行策略](../../../../AGENTS.md#任务规模与执行策略)说明检查粒度、覆盖范围及建议。

## 状态

Alpha 使用 ADR 对应的镜像 plan 目录，其他长任务使用[按任务归档的 plan 子目录](../SKILL.md#计划归档)。维护 `TASK_STATE.md`，记录：

- 目标/非目标、source docs、获批范围与操作权限。
- 当前阶段、任务依赖、文件所有权、已完成与下一步。
- 实际验证命令和结果、findings/人工裁决、未验证风险。
- 整体与专项 reviewer 的授权、模型、快照、轮次、结论及主 agent 修订验证状态；性能 reviewer 是否启用的裁决和已授权测量范围、剩余批次。
- 暂停原因、恢复入口；关联 PLAN/TEST_CONTRACT/REVIEW，不重复抄全文。

阶段结束、暂停前或预期上下文压缩前更新。状态与报告默认 ignored，不 stage/commit。

## 恢复

读取根/就近 AGENTS、获批 plan、状态与必要 source docs，再检查当前 git 状态。简述当前阶段、下一步和风险；状态与代码不一致时先对齐事实，不从旧记录推定授权或验证仍有效。

## 评审与停止

常规评审按 [整体与专项单轮评审](../../flow/review.md)。实现收敛后集中执行一轮获批审查，修订由主 agent 自审和验证，不安排 reviewer 复核；恢复任务不重置已完成评审或测量批次。最终整体检查使用计划已声明的主 agent 自审或获准多模型交叉评审，不临时追加代理。

同一步连续三轮验证失败、单轮评审后的修订验证仍有阻断、scope/公开契约/授权变化或 git 状态无法归属时停止交人工。Contract Auditor 的更严格阈值按 [收尾标准](wrapup.md)。获准多次 commit 时按功能闭环、风险和验证边界切分，不自动 push/tag/publish。
