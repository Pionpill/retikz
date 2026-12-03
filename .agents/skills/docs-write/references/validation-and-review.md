# 文档同步、验证与评审

## 实现后的文档同步范围

从实际代码实现、测试契约与已批准任务确定受影响页面（旧正文只查事实和链接，不作为新结构模板）：

- **API / props 变化**：同步示例说明与生成参考（按 `docs-reference` 走生成器，不手改 generated include）。
- **Schema / IR 变化**：更新 `schema-registry.ts`、中文字段点路径翻译及对应使用说明。
- **默认值、错误与 DSL 行为变化**：全仓搜索旧表述并同步教程、示例与参考。
- **新增 / 删除 / 改名能力**：同步 `contents`、`data`、`i18n`、站内链接、生成配置与注册器；按需建页，不凑空页型。

## 最小有效检查

先用 `pnpm exec oxfmt --threads 3 <changed-files>` 格式化，再按改动分级验证：

| 改动类型                                           | 必做检查                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 纯 MDX 正文、表格、链接                            | Oxfmt、`git diff --check`、`check:static`、关键页面与链接核对                                    |
| frontmatter、章节、MDX 组件                        | 上述 + `zh`/`en` 标题、TOC、侧栏与渲染布局                                                       |
| demo、data、helper、MDX import、导航/i18n/registry | 上述 + `pnpm --filter @retikz/docs exec tsc --noEmit`、受影响 `oxlint`、对应页面与 controls 交互 |
| 仅改 skill / 迁移脚本                              | frontmatter、相对链接、旧入口残留；脚本加 `node --check` 与已有脚本测试                          |

- **机械完整性检查**（提交任何 Docs 改动前必跑）：
  ```bash
  pnpm --filter @retikz/docs run check:static
  # 或指定子树快速检查：
  node .agents/skills/docs-write/scripts/check-doc-integrity.mjs --scope <module-or-subtree>
  ```
- **构建与运行时巡检**：`check:build`、`check:runtime`、`check:demos` 仅在用户明确要求时执行（完成后提示用户可选）。
- **常见坑**：
  - 新增 demo 报 `Demo ... not found` 时，先重启当前工作区 dev 服务再查文件名与 registry。
  - 移动/重命名 registry glob 匹配文件后，相关 Vitest 须加 `--fsModuleCache=false`。
  - 无法开浏览器时明确报告“视觉复核未执行”，不以静态检查代替页面核验。

## 审查清单与读者评审

### 主 Agent 自审清单

1. **源码能力全覆盖**：对照对应包/模块的公开 `exports` 逐项勾稽，确认全部公开能力、重载、错误码与关键行为分支均已覆盖（正文指南与 API 参考无遗漏、无过期行号）。
2. **可读性与阅读顺序**：从头顺读，排查术语堆叠、概念未解释先用、逻辑跳跃、翻译腔官话以及图文脱节；确认每张图前有观察点、图后有结论。
3. **契约与源码真实性**：公开导入、默认值、优先级、错误分支与 `<ApiSourceLink>` 行号全部核对当前源码；不把内部成员冒充公开 API。
4. **页型与双语一致**：结构符合页型（独立用法页含 `ComponentProps`，组件合页原理节首有选读 Tip 且不加 `ComponentProps`，API/原理页不加 `ComponentProps`）；`zh`/`en` 语义、分组、demo ID 与 controls 结构一致。
5. **Demo 与页面表现**：功能节有就地 demo 与有效 controls（测默认、极值、条件显隐与 Reset），`ComponentAlert` 标题正文正常渲染，无裁切/遮挡/未解析 `**`。

### 独立读者评审（默认 Hydrogen）

- **默认模型与触发时机**：读者评审**默认统一使用 Hydrogen**。按 `llm-roles` 的 Gemini 参考页，完整撰写或大范围重写文档完成后，在已批准计划范围内安排一轮只读 Hydrogen 读者评审（局部润色、机械迁移与 skill 调整由主 agent 自审即可）。
- **严格隔离输入**：使用 fresh 上下文，**只给目标正文与页面图示**，不给 `AGENTS.md`、skills、源码、测试或 diff。
- **关注点与裁决**：聚焦通顺度、首次理解障碍、缺失前提、术语堆叠、逻辑跳跃与图文衔接；问题按 `BLOCKING`（契约失真、缺关键前提、双语缺漏、链接/demo 不可用）与 `WARNING`（影响阅读效率）分级，由主 agent 结合源码契约裁决优化（默认一轮，不自动追加复审）。
