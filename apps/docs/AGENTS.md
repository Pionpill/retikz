# apps/docs 工作指南

retikz 文档站。根 [`AGENTS.md`](../../AGENTS.md) 的全仓约定继承生效；本文件只补 docs 站特有结构、运行时约束和验证分级。

## 概览

- 用途：最终用户文档站 + 库开发调试入口。
- 部署：<https://loqiv.github.io/retikz/>
- 内容载体：MDX 双语（zh / en），运行时编译，不做 SSG。
- 技术栈：Vite、React 18、react-router 7、Tailwind v4、shadcn/ui vendored、lucide-react、react-i18next、MDX runtime、zustand、sonner。

## 目录与路由

```text
apps/docs/src/
  app/                  入口、App 装配、顶层路由、全局快捷键、根布局、Header、全局面板容器
  modules/docs/         文档阅读模块：contents、data、DocLayout、MDX runtime、demo preview、docs 专属 store/lib
  i18n/                 zh / en 文案与类型增强
  components/ui/        shadcn vendored，不直接手改
  components/shared/    真跨模块复用组件，如 Shortcut
  components/icons/     品牌图标
  store/                全局 zustand store：theme、layout
  lib/                  无 React、无业务模块依赖的底层工具
  index.css             Tailwind v4 入口和主题变量
```

路由：

```text
/:moduleId
/:moduleId/:sectionId
/:moduleId/:sectionId/:pageId
/:moduleId/:sectionId/:pageId/:subPageId
```

URL 段、`modules/docs/data/` 节点 `id`、`modules/docs/contents/` 目录段三者强耦合，改一处必须同步其余两处。重定向逻辑在 `src/app/routes.tsx`。

## 写文档先读 skill

docs 内容规则不复制在 AGENTS 中，按场景读取对应 skill 并按需加载其 `references/`：

- 文档内容与站点 UI 均从 [docs](../../.agents/skills/docs/SKILL.md) 进入：页面使用组件按页型与 demo 规则；修改 React 组件、layout 或 shadcn 组合时按[站点 UI 开发](../../.agents/skills/docs/reference/site-ui.md)。

关键不变量：

- 文档页面通常是 contents + data + i18n 三处协同。
- zh 是 source of truth，en 跟随；正文不再写 `# H1`，标题来自 frontmatter。
- 新 prop / IR 字段 / schema registry / public API 必须同步 API 表、说明和必要 demo。

## MDX 与 demo

- `MdxContent` 在浏览器端 compile + run，`useMdxSource()` 按路由和语言读取 raw MDX。
- `<ComponentPreview>` 负责 demo、源码、IR JSON 等展示；已有 demo 时正文不要重复粘完整代码。
- 新 demo 使用单份 `<name>.tsx`；可见文案集中在同名 `.i18n.ts`，通过 `lang` 选择。源码展示和旧文件识别遵循 `docs/reference/demos-and-controls.md`。
- 编写 `*.controls.ts` 时，每个可见控件必须在默认状态或 `PreviewControlContract.presets` 中至少一个场景下产生可见图形/结果变化；仅在特定模式生效的控件必须声明 `visibleWhen`，且模式/开关切换后的二级默认值不得与主默认值等价。
- MDX 正文不主动加第三方外链。引用项目内文件时，给用户可点击的 GitHub URL；仅操作说明可保留 inline path。

## UI 与主题

- `components/ui/*` 是 shadcn vendored，不直接手改；docs 阅读专属组件放 `modules/docs/components/`，确认跨模块复用后再放 `components/shared/`。
- Tailwind v4 入口是 `src/index.css`，使用 `@import 'tailwindcss';`、`@plugin`、`@custom-variant`、`@theme` 与 CSS variables；不要新增 v3 风格 `tailwind.config.js`。
- shadcn token 名（如 `--background`、`--foreground`、`--primary`、`--ring`、`--radius`、`--sidebar-*`）必须保留；新 token 同步 `:root` 和 `.dark`。
- 条件 class 用 `cn()`，不要手拼字符串。
- 主题状态由 `useThemeStore` 管理，并同步 `.dark` class 到 `<html>`；不要在业务代码里手动 toggle DOM class。

## i18n

- 语言：`zh` / `en`，fallback 为 `zh`。
- `zh` 定义 `I18nResources`，`en` 反向受类型约束；缺 key 应由类型检查暴露。
- 数据层 `label` 用完整 i18n path，调用方直接 `t(label)`，不要动态拼 key。

## 路径别名

- `@/*` -> `apps/docs/src/*`，由 `vite.config.ts` 与 `tsconfig.json` 同步声明。
- workspace 包通过 `@retikz/core`、`@retikz/react`、`@retikz/plot` 等导入；Vite 配置让 workspace 包走 HMR。

## Blog

blog 是 docs 站的顶层 module，路径为 `/blog/<sectionId>/<slug>`，复用 DocLayout 和 MDX 管线。

- 文章路径：`modules/docs/contents/blog/<sectionId>/<slug>/index.{zh,en}.mdx`。
- zh 必填；en 可选，缺失时页面 fallback 到 zh。
- frontmatter 额外需要 `date` 与 `tags`。
- 写作按[博客页型](../../.agents/skills/docs/category/blog.md)，定稿转外站按[导出流程](../../.agents/skills/docs/flow/export.md)。

## 快捷键

- `Ctrl+L`：复制当前页 URL。
- `Ctrl+B`：切换左侧文档目录。
- `Ctrl+Alt+B`：切换右侧 TOC 抽屉。

## 常用命令

```bash
pnpm --filter @retikz/docs dev
pnpm --filter @retikz/docs build
pnpm --filter @retikz/docs lint
```

Retikz 本地 Web 服务统一使用 `7xxx`：Docs 使用 `71xx`，Bench 使用 `72xx`。每个 clone / worktree 在仓库根目录被忽略的 `.env.local` 中用 `RETIKZ_DEV_SLOT` 设置两位槽位；Docs 端口为 `7100 + 槽位`，未配置时使用 next 槽位 `01`，即 `7101`。需要单独调整 Docs 时可用 `RETIKZ_DOCS_PORT` 精确覆盖。

长期槽位固定为 main `00`、next `01`、next-kernel `02`、next-library `03`、next-schematic `04`、next-viz `05`、next-tooling `06`；feature / 临时 checkout 使用 `50–99`。启动前先检查并复用当前工作区已有服务。Vite 必须保持 `strictPort: true`，端口被占用时不得自动改用其它端口。

`apps/docs` 不发布 npm 包，可以用包内 build 脚本；packages 下仍按根 AGENTS 避免会污染源码树的 tsc 调用。

## 验证分级

每次提交 Docs 改动前，必须运行 `pnpm --filter @retikz/docs run check:static`。完成静态检查后，提示用户选择是否运行生产构建 `check:build` 和生产运行时巡检 `check:runtime`；两者仅在用户明确要求时执行。用户明确要求运行 `check:runtime` 时，包含其依赖的 `check:build`。

demo 渲染巡检使用 `pnpm --filter @retikz/docs run check:demos`，只在用户授权运行时检测时执行。默认复用当前工作区的 Docs 开发服务；没有服务则启动，并在检查结束后关闭本次启动的实例。用 `--path` / `--lang` 限定范围，或用 `--url` 直接检查已运行服务上的单页。仅检查生产产物时，先执行 `check:build` 再加 `--preview`。

巡检串行验证中英文普通预览、画廊缩略图及响应式实例，报告写入 ignored `notes/reports/`。页面加载通过不代表 demo 渲染通过，失败和未能进入检测的页面必须单独报告；默认巡检不覆盖全部 controls 组合。

可控 demo 的控件生效性与增量等价性检查使用 `pnpm --filter @retikz/docs run check:controls -- -t "<scope>"`（如 `-t "kernel/visual/style"`）；不传 `-t` 时扫描全站全部 `*.controls.ts` demo。

| 改动类型                                                          | 最小验证                                                                      |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 只改 MDX 正文、表格、说明文字、站内链接                           | `check:static` + `git diff --check` + 打开页面 / 关键链接                     |
| 新增 / 修改 demo、data、helper、MDX import                        | `check:static` + docs `tsc --noEmit` + 对应范围 `check:controls` + 浏览器确认 |
| 修改 `src/modules/docs/data` sidebar、`src/i18n`、schema registry | `check:static` + docs `tsc --noEmit` + 对应路由可访问                         |
| 用户明确要求 CI / 发布产物等价验证                                | `check:build`；如明确要求，再执行 `check:runtime`                             |

如果类型检查被无关未提交改动挡住，不要顺手修不相关范围；汇报阻塞文件和错误即可。
