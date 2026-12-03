# AGENTS.md

面向 AI 编码助手和人类贡献者的全仓工作指南。根文件只放全仓硬规则；目录细则看就近 `AGENTS.md`，长流程和页型规则按 `.agents/skills/*` 动态加载。

## 项目定位

retikz 是受 LaTeX TikZ 启发的 TypeScript 绘图库：用组件或 JSON IR 描述节点、路径、箭头、图表等图元，编译成 renderer-agnostic 的 Scene，再交给 SVG / Canvas 等后端渲染。

- Monorepo：pnpm workspace，glob 为 `packages/*/*` + `apps/*`
- [Kernel](packages/kernel/AGENTS.md)：基础契约、几何、编译、渲染与宿主接线
- [Library](packages/library/AGENTS.md)：跨领域复用的绘图组件、布局与扩展
- [Schematic](packages/schematic/AGENTS.md)：关系图语义与自动布局
- [Viz](packages/viz/AGENTS.md)：数据、绘图、图表与表格
- Apps：[文档站](apps/docs/AGENTS.md)与评测工具 `apps/eval`

## 设计原则

- 所有 Vanilla 包在编译侧只封装对应领域核心编译包的公开契约；可以展开等价作者简写、提供已有宿主接口的实现，不得新增底层未定义的编译选项、样式默认值或编译语义。新增编译能力由对应领域的核心编译包定义。

- 上层包的底层机制优先复用 `@retikz/foundation`、`@retikz/math`、`@retikz/core` 的公开能力；实现前先检索项目内已有 capability、类型、工具和模式，确认不能满足需求并说明理由后才能自建。移除领域词汇后仍成立、被多个官方 Tier 2 包复用的通用绘图组件进入 `@retikz/standard`。Plot、Table 等领域包可以单向依赖 Standard 的公开 capability，但 Standard 不得反向依赖领域包；React / Vanilla / Docs demo 仍通过 adapter、sugar、composite、lowering、renderer 扩展表达力，不要绕开基础包另造平行 IR、平行渲染语义或平行几何底座。
- 当前需求明确需要扩展的公开能力，优先建立统一的 Definition / registry / capability contract，再实现内置能力。内置与自定义应复用同一套注册、解析和消费逻辑，不要拆成“内置白名单 + 扩展补丁接口”。
- 新增或改变公开能力、IR / schema、扩展契约、pipeline / lowering、Scene / manifest、跨包职责或 adapter 独有能力前，先读 `notes/architecture/capability-design.md` 和所属能力域的 completeness 文档，并在 ADR 设计阶段完成能力归属、包边界与闭环检查，结论写入同步镜像 plan。纯 bugfix、文案和行为等价重构只需确认不改变能力边界。
- 上述设计还必须用 `test-contract` 把行为、可观察结果、不变量、反例与最低测试层写入 ignored 测试契约矩阵；覆盖率不能代替该矩阵。
- 包不是功能收纳桶。每个发布包必须在就近 `AGENTS.md` 明确解决的问题、拥有的契约、不拥有的能力、输入与输出及缺口流向；新增能力只有在直接服务包使命、符合输入输出边界并能形成完整闭环时才能进入。实现方便、当前代码位置或单个消费方需求不能决定长期所有权。
- 选择能完整满足当前需求的最简单方案；只在当前契约或已验证复用需求要求时抽象，不做预防性抽象，不增加没有当前消费者的配置层、扩展点或间接层。
- 任何长期保存、跨层传递或对外暴露的状态、契约和中间结果，默认只保留独立事实源与下游必需字段；由现有字段可确定推导出的缓存 key、索引、展示或适配投影应由消费者按需计算，不重复写入源模型或公共契约。多个消费者确实共享且语义稳定时，才抽取命名明确的纯 helper
- 跨越多层的能力先跑通一个最小端到端闭环，再按已验证需求逐层扩展；不得为尚未实现的复杂度提前拆除、替换或拆散已经可工作的路径。
- 组件和模块保持单一关注点与清晰边界，分离数据、业务、编译、渲染和适配等职责；通过公开契约协作，避免跨层耦合和职责混杂。
- 过时的 API、schema、实现和路径直接删除，不保留向后兼容；禁止添加兼容层、旧名别名、migration / fallback 逻辑或新旧双轨。
- 架构决策面向长期演进并直接采用当前可判断的长期方案，不接受“先这样、以后再优化”的临时设计；若当前约束不足以形成长期方案，先停止实现并补齐决策。
- 做架构、能力归属或扩展机制决策前，先调研成熟项目和产品的同类设计，提炼已验证的经验、约束与适用边界；不得只凭设想发明方案。

## 动态规则

- 任务开始先按“任务规模与执行策略”判定小 / 中 / 大，再加载对应 flow；多个条件并存时取最高级。
- 查找 ADR 先用 `pnpm adr:search <关键词> --owner <owner>` 检索摘要，可加 `--version v0.x`；未命中时换词、扩大范围或加 `--body` 补查。再阅读全文命中 ADR 并追踪前置 / 替代关系，不默认全量读取；检索规范见 `develop-design`，发布全文审计不因此省略。
- 新增、移动、拆分或审查 `packages/**` 的目录、文件、导出类型、函数、枚举、registry 或组件命名时，先读 `.agents/skills/standard-name/SKILL.md`。改文件分层、依赖方向、shared / schemas / contract / providers / resolve / Vanilla normalize / pipeline / compile、define-registry 能力，或进行 Tier 2 composite 设计 / review 前，先读 `.agents/skills/standard-structure/SKILL.md`，再按实际层级读取其 references；命名仍以 standard-name 为准。
- 写或评审 `apps/docs` 正文、demo、插图与导航前，读 `docs-write` 并按需加载对应 references；写公开 JSDoc、生成 API 参考或维护 Schema registry 读 `docs-reference`；博客与外站转换读 `docs-blog`；改站点 React/UI 代码读 `develop-docs`。
- 大型任务在执行计划获用户确认后读 `flow-long-task`；性能测试明确获准结果后自动优化时，也按 `test-performance` 使用其状态管理，不因此升级任务规模。其余中小型任务不读 `flow-long-task`。主模型为 Astra / Sol 且计划已授权多 agent 协作时再读 `gpt-develop-flow`，主模型为 Carbon / Neon 时读 `gemini-develop-flow`（Gemini 写改文档时也可直接遵循其中的文档重写规则）；中型仅在包含可分离实现或专项评审且计划明确授权模型角色分工时启用多 agent 调度。中小型任务不因多文件、多步骤或可能多 commit 自动升级。
- Alpha / Beta / RC 按 `flow-development` 选择阶段 reference；主题按 `theme-contract` 选择风格 reference。发包、跨模型评审、文档外站转换按对应 skill 执行，不把步骤复制进 AGENTS。
- ADR 分当期与长期：各 owner 的 `v<major>.<minor>/` 存编号提案，长期决策在 `settled/` 平铺主题文件，不编号；roadmap 按版本平铺在所属组的 `_notes/roadmaps/`（保留 family 层），只记录版本目标与必要边界；未排期待办按最小职责范围进入组或模块的 `_notes/TODO.md`，ADR 仅用编号链接，细则见 `develop-design`。ADR `Accepted` 表示设计获批，不代表实现或发布完成。
- 所有发布组发包前都必须按 `package-publish` 从实际交付改动及依赖识别相关 ADR，逐篇阅读全文审计长期一致性、状态与当前公开契约；未纳入本次交付且不影响发布快照的未完成能力不阻塞发布、不因 alpha 递增迁移。ADR 不得残留文件 scope、私有实现、测试 case / 路径 / 命令、commit 切分或 review 记录。不得以状态字段、roadmap 勾选或 commit message 代替内容检查。
- 重构用 `develop-refactor`，局部只读审计用 `develop-review`；对指定范围按专项全量检查并逐条汇总裁决时，用 [full-audit](.agents/skills/full-audit/SKILL.md)。
- 规范沉淀检查是每次任务收尾的必做项，不限于问答。执行过程中发现可复用的约束、用户偏好、流程或操作模式，或实际采用了与现有规范 / skill 不同的命令、参数、步骤时，必须记录候选项，并在完成当前任务后检查是否值得抽象或修正规范。
- 有值得沉淀的候选项时，必须在最终回复中简述发现、与现有规则的差异及建议写入的 `AGENTS.md` / skill，并明确询问用户是否写入；不得只报告任务完成而省略询问。仅提出已执行验证、具有复用价值的内容，不将一次性变通直接固化；未经用户明确同意不得修改规范 / skill。没有候选项时无需额外汇报。
- 向 `AGENTS.md` / skill 添加规则必须简洁干练，只写可执行约束，不扩写背景、不放长例子，优先节省 token。
- 对用户问题保持中立客观，优先考虑功能拓展性和抽象程度；有更好方案或质疑时先对齐讨论，只有把握 ≥ 90% 才编辑内容。

## 任务规模与执行策略

任务开始先按实际语义、风险和依赖判断规模；文件数与代码行数只能辅助判断，不能单独升级：

| 规模 | 默认范围                                                                  | 执行策略                                                                                                                                                                                                                                                  |
| ---- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 小   | 局部文档改动、局部 bugfix、变量或私有命名调整、格式与机械修改             | 主 agent 直接执行，做受影响范围验证；默认不写临时 plan、不调度 subagent、不使用 `flow-long-task` / `gpt-develop-flow` / `gemini-develop-flow` 多 agent 调度与 `cross-review`                                                                              |
| 中   | 临时 plan 修复、文档大调整、优化型重构、范围清楚的多文件改动              | 执行前在对话中给出一次执行计划并等待用户确认；默认由主 agent 执行；默认不启用专项 reviewer，所有 subagent 均须获批                                                                                                                                        |
| 大   | ADR 执行、功能型重构、新增或重塑公开能力、跨包架构 / 公开契约的大范围变更 | 执行前确认完整计划，默认列出代码范式与性能 reviewer 并建议开启；按需使用 `flow-long-task`，获用户授权时按主模型使用 `gpt-develop-flow`（Astra / Sol）或 `gemini-develop-flow`（Carbon / Neon）；只有最终整体 review 或用户明确要求时才使用 `cross-review` |

局部 bugfix 若扩展为公开契约、跨包行为或功能重构，升级到中 / 大；优化型重构若改变功能或能力边界，升级为大。任务执行中发现规模判断失效、scope 超出已确认计划或需要新增外部权限时停止并重新确认。

中大型任务的执行计划必须在对话中一次说明并由用户确认：

- 规模与判断依据、目标、非目标、预期文件 / 包范围和主要步骤。
- 验证命令、提交边界、预计常规 review 次数与最大循环次数、是否进行最终 `cross-review`。
- 是否调度 subagent、使用哪些实际可用模型、角色、并发波次和文件所有权；未写入计划即视为不授权。
- 是否 stage / commit；计划 commit 时先读取实际生效的 `user.name` / `user.email` 并一并确认。push / tag / publish 仍分别明确授权。

用户确认后，计划内的实现、验证和已声明 subagent / review 连续执行，不在每个阶段重复询问。只有 scope / 架构 / 公开契约超出计划、授权动作变化、外部阻塞或达到计划内失败阈值时才中断交人工。小型任务无需计划确认，按明确请求直接执行。

长任务、审计或 review 请求确认时，分别说明已用与拟用的检查粒度（粗粒度关键词筛查 / 细粒度 LLM 阅读实现、调用链与测试）、覆盖范围和盲区，给出推荐粒度及理由供用户确认。筛查命中仅是候选，不作为细读结论；用户已选定粒度时不重复询问。

### 主模型匹配

按需求不确定性、决策代价、包边界和验证难度选择主控，不按文件数分档。大型架构决策由 Astra / Sol 或 Carbon / Neon 主控。当前主控能胜任就继续，不因高档模型执行小任务而暂停；能力不足时说明风险、推荐角色并请用户裁决，不自动切换模型。

模型适配不授予调度权限。计划需委派时按 [GPT 模型调度](.agents/skills/gpt-develop-flow/SKILL.md) 或 [Gemini 模型调度](.agents/skills/gemini-develop-flow/SKILL.md) 选当轮可用的具体 ID；已批准模型不可用且无获批替代方案时再确认。

## 文件与依赖

- 文本文件统一 UTF-8 读写。PowerShell、脚本或编辑器写中文文档、JSDoc、MDX、skill 内容时必须显式指定 UTF-8。
- 共享依赖版本统一写在 `pnpm-workspace.yaml` 的 `catalog:`；子包 `package.json` 使用 `"catalog:"`，不要硬编码重复版本。
- React / React-DOM 对库包是 peerDependencies，本地开发再通过 devDependencies 走 catalog。

## 临时产物

- AI / superpower / plugin 为长任务保上下文、做临时决策、审计或计划而生成的报告和计划默认不入库。
- 这类文件放到 `.gitignore` 已覆盖的本地目录：`notes/reports/`、`notes/plans/`、任意 `**/_notes/reports/`、`**/_notes/plans/`；不要 stage / commit。
- 正式测试只保留 tracked runtime case `tests/**/*.test.ts(x)`；TypeScript 可直接判断的类型关系由生产代码与 `tsc --noEmit` 负责，不编写独立测试；仅服务当次流程、排查或对照的 case 使用 ignored `tests/_scratch/*.test.ts(x)`，不因先写或跑绿而永久保留。准入与转正按 [单元测试规范](.agents/skills/test-contract/references/unit-tests.md)。
- 不得新增 `*.typecheck.ts(x)`，也不得在 runtime 测试中使用强转、`expectTypeOf` 或 `@ts-expect-error` 触发 TypeScript 已拒绝的字段、互斥 union、必填项或封闭判别分支。
- 临时 Vitest case 只放受影响 workspace 的 `tests/_scratch/`。用 `pnpm temp:test --workspace <workspace-directory> --file tests/_scratch/<case>.test.ts` 指定单个文件运行；默认完成后自动删除，只有人工显式传 `--keep` 才保留，异常终止后仍须核对残留。不要 `git add -f` 此目录。
- 如果新流程需要新的临时产物目录，先征求用户确认并补 `.gitignore`，再写入该目录。

常用命令：

```bash
pnpm install
pnpm lint # 全仓 lint，仅发布 / CI / 明确要求全量验证时使用
pnpm --filter @retikz/core build
pnpm dev:docs
```

## 验证策略

- import 排序和格式化统一由 Oxfmt 执行；Oxlint 负责原生 lint 与类型感知规则，正式类型检查仍使用 `tsc --noEmit`。
- 泛型命名、export 顺序、错误类契约及 React Compiler config/gating 由 LLM 按 `standard-name`、本文件错误规范和 `develop-review` 自审；lint 通过不代表这些约束已自动验证。

默认只验证当前或受影响 workspace；跨包公共契约、发布前、CI 复现或用户明确要求时才扩大到全仓。日常修改与发布的测试默认仅限功能性检查；性能、压力、基准及 LLM 测试必须获得当前对话针对该类测试及范围的明确授权，“发布”“全量验证”“修复所有问题”不构成授权。

执行前检查脚本及用例范围；`test:changed`、`test:run`、`test:full` 等聚合入口也不得夹带未授权测试。混合套件须显式筛选功能性用例；无法可靠隔离时只运行已确认的功能性子集并报告缺口，不先运行再解释。范围小优先受影响的功能性用例，大范围重构或功能大改可扩大功能性覆盖。

```bash
pnpm exec oxfmt <changed-files-or-scope>
pnpm --filter <pkg> exec oxlint . --fix
pnpm --filter <pkg> exec tsc --noEmit
pnpm --filter <pkg> test:changed # 先确认不包含未授权测试
pnpm --filter <pkg> exec vitest run <test-file>
pnpm --filter <pkg> test:run # 仅在已确认全部为功能性用例且需扩大覆盖时使用
```

- 改完内容先用 Oxfmt 格式化相关文件或目录，再按改动类型继续验证。
- 改 `*.ts` / `*.tsx` / `*.json` / 配置等结构化文件：先跑受影响包 `oxlint --fix`，再跑对应 `tsc --noEmit` 和必要测试。
- 只改纯 MDX 正文、表格、站内链接：先跑 Oxfmt，再至少跑 `git diff --check`，并验证关键链接 / 页面可访问。
- 改 docs demo / data / i18n / sidebar / schema registry / MDX import：按 `apps/docs/AGENTS.md` 和 docs skills 的分级规则验证，通常需要 docs 包类型检查。
- 提交 `apps/docs` 改动前必须运行 `pnpm --filter @retikz/docs run check:static`；完成后询问用户是否运行 `check:build` 和 `check:runtime`，仅在用户明确要求时执行。用户明确要求运行时巡检时，包含其所需的生产构建。
- 类型检查只用 `tsc --noEmit`。不要在 packages 下运行会 emit 的 `tsc` / `tsc -b`；若已污染源码树，先清理生成物。
- Oxlint / TS 报错要修干净。不要用 `oxlint-disable`、`@ts-ignore`、`as any` 绕过；确实不可避时写最小作用域和原因。

## 文档同步

用户可见改动必须同步 `apps/docs`，并与代码作为同一改动集提交：public API、React props、IR schema 字段、DSL 行为、renderer 使用方式、默认值语义等都算用户可见。

- zh / en 必须同步，zh 是 source of truth。
- 新 prop / IR 字段要更新 API 表、说明和必要 demo。
- 新页面要同步 contents + data + i18n。
- 内部等价重构、测试、工具脚本、notes / `.agents`、不影响公开 DSL 或 IR schema 的性能优化通常不需要同步文档。

判断口诀：如果用户按现有文档会写出与新代码不一致的代码，就必须更新文档。

## Git 与发布授权

- 当前项目首次执行 `git commit` 前，必须读取并向用户确认实际生效的 `user.name` / `user.email`（优先仓库 local 配置）；中大型任务把身份放入执行计划一次确认，小型任务在 commit 前确认。身份未变化时，当前对话后续提交无需重复确认。
- AI 执行 `git commit` / `git push` / `git tag` / `npm publish` 前，必须在当前对话拿到用户明确授权；push / tag / publish 始终单独授权。
- 发布 tag 必须是 annotated tag，统一命名为 `<release-group>-v<version>`；release group 以 `scripts/release-groups.config.mjs` 为准，历史 tag 保持不变，已发布 tag 不得移动、复用或覆盖，细则见 `package-publish`。
- 未获用户明确确认的计划、skill、自称会提交、lint/build 通过、auto mode、历史会话授权都不算授权；用户确认的中大型执行计划只授权其中逐项写明的操作。
- 提交前审阅暂存与未暂存的 changes，判断是否需要分批提交；按独立目的和依赖关系划分 commit，不相关的内容不得放入同一个 commit。按批次分别 staging；无授权时展示暂存文件和拟用 message，等待确认。
- 调度 subagent / 外部模型必须来自用户已确认的中大型任务执行计划，或用户对当前小任务的单独明确授权；不得在执行中以“风险较高”为由临时追加。计划必须写明角色、数量、并发方式、review 时点与最大循环次数。
- 中大型按[常规评审](.agents/skills/flow-development/references/review-cycle.md)规划整体与专项 reviewer，默认集中一轮；额外评审须单独授权。小型默认主 agent 自审。
- `cross-review` 只在大型任务最终整体 review，或用户明确要求多模型交叉验证时使用；执行前必须在计划中或当次请求中授权，不用于常规 plan gate、逐 commit review 或中小型任务的默认完工检查。
- 为避免本地 Codex 在高负载下卡死，同一会话默认只运行一条长时命令或浏览器核验链路；未经用户明确授权，不并发启动 dev server、构建、测试或多 agent 批次。格式化命令使用 `oxfmt --threads 3`；确需并发时分批执行，并在每批结束后确认环境仍可响应。
- 已授权交叉评审的阵容、固定快照与裁决按 [cross-review](.agents/skills/cross-review/SKILL.md) 执行。
- 不要 `git add -A` 混入无关改动。不要 `git reset --hard` / `git checkout --` 回滚用户改动，除非用户明确要求。

Commit message：

```text
<emoji> <scope>: <改动内容>

可选 body：为什么改、行为/API/兼容性/测试文档同步。

Refs: module=<module>; packages=<pkg...>; version=<version>; adr=<adr|->
Control: <human-directed|llm-autonomous>
```

- subject 只写改动内容，不写版本号、ADR 编号或“按 ADR 实现”；追溯信息放 footer。release / tag commit 可写版本。
- `scope` 用包或分组名，不带 `@retikz/`：`core` / `render` / `react` / `vanilla` / `tex` / `plot` / `docs`。
- 常用 emoji：🚧 开发、✨ 功能、🐛 修复、♻️ 重构、🚚 移动、📝 使用文档、📐 设计与规范（ADR、roadmap、架构设计与规范文档）、🔧 工程、🤖 LLM / Agent 流程、📦 打包、➕ 依赖、🔥 删除、🔖 发布、✅ 功能测试、⏱️ 性能测试（基准用例、采样、预算与报告）、⚡ 性能优化（生产代码运行性能）。

## 分支策略

- `main`：稳定发布线，只接正式发布、hotfix、发布后文档补丁。
- `next`：下版本集成真源，release 只从这里切。
- `next-kernel`、`next-library`、`next-schematic`、`next-viz`：方向集成分支；功能改动先合 `next`，不直接进 `main`。
- `feature/*`、`release/*`、`hotfix/*` 按任务需要创建；创建 / 切换 / 合并 / 删除分支前确认确实需要。
- 分支同步由 GitHub Actions 自动开 PR：`main -> next`，以及 `next -> next-kernel`、`next -> next-library`、`next -> next-schematic`、`next -> next-viz`。冲突和 CI 在 PR 中处理，不静默强推目标分支。

## 代码风格

- 仅用于开发调试的代码及其专属计算统一放入 `if (__DEV__)`；生产必需的校验、异常和用户诊断回调不得受此开关控制。Vite 入口接入共享 DEV 插件，仓库内 Node/tsx 源码入口预加载 `config/dev-runtime.mjs`；库产物保留环境判断，由消费方生产构建裁剪。业务源码不自行读取 `NODE_ENV` 或定义运行时 DEV 常量。
- TypeScript ESM；目录、文件、符号、enum、registry 和组件命名统一遵循 `standard-name`。
- 互斥分支达到 3 个及以上（含默认分支）时，使用 `switch/case`，不用 `if/else if/else` 链。
- 调用方负责在输入被使用期间保持已类型化的配置、定义及其成员稳定；内部不为防范调用方原地修改而复制、冻结输入或检查其稳定性，违约后果由调用方承担。
- 外部输入需要运行时不可变快照时，只在接收边界对本方拥有的数据使用 `Object.freeze` 等手段；不冻结借用的调用方对象。仅公开只读快照、共享容器防误改入参及 COW 事务槽使用只读类型；单向内部上下文、阶段产物与可变容器不机械嵌套 `Readonly`，也不为中间结果逐层复制或冻结。
- 内部代码依赖明确的 TypeScript 类型契约，不为纯 JavaScript 调用额外维护 `unknown`、`typeof`、`Array.isArray`、对象结构探测、重复 `throw` 或错误分支；纯 JavaScript 调用方自行负责类型校验。
- `packages/**/src` 由 Retikz 主动创建的错误必须是 `RetikzError` 或其子类，自定义错误类统一命名为 `RetikzXxxError`；每个发布包一般只保留一个统一的 `Retikz<Package>Error`，通过 code、message、details 与 cause 区分失败。只有错误边界独立且调用方确实需要按 class 分支，或存在额外稳定结构字段时，才允许增加专用错误类型。生产源码不得创建原生 `Error`；第三方或用户回调异常在 Retikz API 边界包装为 owner 错误并原样保留为 `cause`，测试可用原生 `Error` 模拟外部失败。
- JSON、持久化配置和其他类型不明确的外部输入只在 parse / schema 入口完成一次解析和校验；adapter 只将已类型化的 `InputXxx` 调度至 Vanilla API `normalizeXxx`。纵向领域 `resolveXxx` 只校验补全后才出现的领域不变量与真实上下文错误；不得在 normalize、resolve、lower 或 emit 重复 schema 已覆盖或明确 TypeScript 类型已保证的校验。已类型化的 Tier 2 封装和扩展回调由作者负责满足契约，不强制 Schema 解析；用户编写的代码不等同于外部数据。校验边界按数据来源判断，不按包边界判断；内部调用、跨包传递和官方编译产物消费不得重复执行 schema 结构校验。Schema 仍可用于类型派生与权威默认值复用，不得借此重新解析完整内部对象。
- barrel 按当前入口的可见性选择导出形式：转导出与来源模块的全部导出完全一致时，直接用 `export *`，不重复列举成员；仅部分 API 需要暴露、其余仅供内部复用时用 `export { ... }` 精选导出，类型使用对应的 `export type` 形式。
- 包根 `index.ts` 的每项导出都须审查公开必要性、契约稳定性及消费方影响；内部复用不构成包外公开依据，避免将实现细节变为公共 API，使后续内部调整迫使消费方修改代码或升级适配。
- 跨 owner 导入必须走目标 owner 的目录 barrel；带独立 barrel 的稳定子域可作为二级 owner（如 `shared/geometry`）；同 owner 内部可相邻导入，不从其它 owner deep import 到子文件。
- 尽量避免 import / export `as` 重命名；命名冲突优先在定义源头改成准确名称，或由 owner barrel 调整公共面。
- 数组类型写 `Array<T>`，不用 `T[]`；函数优先箭头形式，确需 hoisting / class 方法时例外。
- enum 用 const object enum：`as const` 对象 + `ValueOf` 派生类型；具体命名遵循 `standard-name`。
- JSDoc 默认必须写：导出类型、接口、函数、组件、重要内部 helper、public props 和复杂对象字段都要注释；纯推断 / 重命名别名（如 `ValueOf`、`z.infer`、re-export 收窄）可省略。
- JSDoc 写在声明处；文件头、import、re-export 和纯 barrel 默认不写说明，不用普通注释重复文件名、入口职责或导出分组。位于文件首行的声明仍按声明规则注释。
- 注释和 JSDoc 默认用中文；Zod `.describe(...)` 仍用英文描述契约。
- 中文注释和 JSDoc 的末句不写句号；多句内容只保留句间句号。
- `@description` 写主语义、契约和跨字段行为；`@remarks` 只写设计理由、非主路径补充或未来扩展钩子；默认值写字段级 `@default`。能写到属性上的说明不要堆在整体类型说明里；注释 / JSDoc / 测试标题 / zod `.describe(...)` 不引用 ADR 或历史阶段。
- React 组件用 `FC<Props>`，Props 类型独立声明并导出；props 在函数体内解构；`components/ui/*` 是 shadcn vendored，不直接手改。
- Tailwind v4：入口 CSS 用 `@import 'tailwindcss';`，主题走 CSS-first（`@theme` / CSS variables / `@plugin`），不建 v3 风格 JS config；新 token 同步 `:root` 与 `.dark`。

## IR / Schema / 分层

- IR 必须 100% JSON 可序列化，禁止函数、ReactNode、class 实例。
- 只有可持久化 IR 使用 Zod schema：`XxxSchema` 是运行时真源，允许省略默认字段的 Source 用 `z.input` 派生，解析结果用 `z.output` / `z.infer`；Input、Canonical、compile 消费态不设平行 schema。schema 字段 `.describe(...)` 用英文描述契约，不写 renderer 实现细节。
- 静态默认值保留真实 `.default()`，resolve 复用同一 schema 的默认，不另写一份常量。继承先合并原始配置，再应用默认与变换；直接 parse 的结果是已物化快照，其默认字段再次参与合并时视为显式值。上下文继承的 ZodDefault 字段可用 `.unwrap().optional()` 精确复用权威字段，不复制约束或 describe；细则见 [schema](.agents/skills/standard-structure/references/schema.md) / [resolve](.agents/skills/standard-structure/references/resolve.md)。
- 闭合对象 schema 优先用 `z.strictObject({...})`；不要新增 `z.object({...}).strict()`，除非已有链式组合无法直接表达。
- `IRXxx`、`InputXxx`、`CanonicalXxx`、`XxxResolveContext`、`XxxResolution`、Definition、enum 和阶段函数的命名及目录归属遵循 `standard-name`；纵向领域的 `CanonicalXxx` 由 `resolve/<domain>/resolve.ts` 产出并定义在同 domain `types.ts`。分层意义的 `normalize/` 与阶段级 `normalizeXxx` 只属于 Vanilla API 包。
- 顶层实体判别字段用 `type`，内部子变体用 `kind`。
- 新增 DSL / IR 能力前先归类：Kernel 进 core IR；Sugar 不进 IR，编译期展开为 Kernel；Tier 2 拥有高层 IR，并经 lowering 下沉到 core。
- Sugar 必须与手写 Kernel IR 等价，并配等价性测试。子组遇到 core 表达不了的通用能力，先抽象补 core，不要在子组造平行机制。
