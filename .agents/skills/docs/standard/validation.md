# 文档同步与验证

## 实现后的文档同步范围

从实际代码实现、测试契约与已批准任务确定受影响页面（旧正文只查事实和链接，不作为新结构模板）：

- **API / props 变化**：同步示例说明与生成参考（按 `docs` 走生成器，不手改 generated include）。
- **Schema / IR 变化**：更新 `schema-registry.ts`、中文字段点路径翻译及对应使用说明。
- **默认值、错误与 DSL 行为变化**：全仓搜索旧表述并同步教程、示例与参考。
- **CLI 与随包 Skill 变化**：同步 `kernel/packages/cli/*` 及 API 参考生成器（`scripts/api-reference/cli*`）；随包 `skills/` 增删改同步 `package-skill/registry.ts` 与对应 `<PackageSkill>` 页面及 `/kernel/packages/cli/skills` 领域清单。
- **新增 / 删除 / 改名能力**：同步 `contents`、`data`、`i18n`、站内链接、生成配置与注册器；按需建页，不凑空页型。

## 最小有效检查

先用 `pnpm exec oxfmt --threads 3 <changed-files>` 格式化，再按改动分级验证：

| 改动类型                                           | 必做检查                                                                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 纯 MDX 正文、表格、链接                            | Oxfmt、`git diff --check`、`check:static`、关键页面与链接核对                                                                                           |
| frontmatter、章节、MDX 组件                        | 上述 + `zh`/`en` 标题、TOC、侧栏与渲染布局                                                                                                              |
| demo、data、helper、MDX import、导航/i18n/registry | 上述 + 受影响 `oxlint`、对应页面与 controls 交互；**文档局部/单次小改不跑 `tsc --noEmit`**，仅在完整重写、多轮累计改动或提交前统一跑一次 `tsc --noEmit` |
| 仅改 skill / 迁移脚本                              | frontmatter、相对链接、旧入口残留；脚本加 `node --check` 与已有脚本测试                                                                                 |

- **机械完整性检查**（提交任何 Docs 改动前必跑）：
  ```bash
  pnpm --filter @retikz/docs run check:static
  # 或指定子树快速检查：
  node .agents/skills/docs/scripts/check-doc-integrity.js --scope <module-or-subtree>
  ```
- **`ApiSourceLink` 漂移处理时机**：多分支开发期间源码路径与行号改动频繁，`<ApiSourceLink>` 路径或行号失配等文档细节问题不在各功能分支或合并时单独追修，统一留待发版前集中处理（仅本次直接改动的页面或用户明确要求时顺手修复）。
- **构建与运行时巡检**：`check:build`、`check:runtime`、`check:demos` 仅在用户明确要求时执行（完成后提示用户可选）。
- **常见坑**：
  - 新增 demo 报 `Demo ... not found` 时，先重启当前工作区 dev 服务再查文件名与 registry。
  - 移动/重命名 registry glob 匹配文件后，相关 Vitest 须加 `--fsModuleCache=false`。
  - 无法开浏览器时明确报告“视觉复核未执行”，不以静态检查代替页面核验。
