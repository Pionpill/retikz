# CLI

将 UTF-8 JSON IR 从文件或标准输入交给公开 schema、provider、Reconciler 和 renderer，输出诊断、SVG 或 PNG。CLI 负责命令行、文件 I/O、退出码和回执；图形能力回到所属领域包，意图识别与风格指导由下游产品负责。随包 Skill 描述本版本的输入与工具，不另存 schema。

## 本地联调

日常开发可以直接运行源码测试；用户说「本地联调」时，验证的是从当前工作区打包、安装后实际可用的 CLI。

1. **构建并打包。** 构建 CLI 和本次涉及的功能包，再用 `pnpm pack` 生成 tarball。即使版本号没变，也不能据此认定旧包包含当前改动。
2. **隔离安装。** 在工作区外的独立测试项目中安装 tarball；涉及改动的传递依赖也要解析到本次打包的文件，不用全局 CLI 或源码链接。在该项目运行 `pnpm exec retikz doctor --json`，核对实际版本、文本测量后端和可用输出格式。
3. **验证本次改动。** 始终用测试项目的 `pnpm exec retikz` 运行相关命令。联调 Core Skill 时，例如先查 `schema core node`，再用 `validate` 和 `render` 处理已安装的 `@retikz/core` 包内的 `skills/retikz-core/examples/showcase.json`，不使用源码目录里的副本。
4. **报告结果。** 给出实际运行的命令、验证结果和产物路径；验收绘图效果时，展示生成的图。

### Agent 盲测

包级题集、集中评分和迭代按 [CLI 集成测评](../../../.agents/skills/test/task/SKILL.md) 执行。

- 仓库外的盲测项目固定命名为 `retikz-cli-playground`；它是临时目录，不初始化 `.git`，也不纳入任何 Git 仓库。主 agent 按上述步骤准备该项目，将 tarball 放在其 `artifacts/` 中。包内示例验通只说明安装和渲染正常，不算盲测结果。
- 获准盲测后，主 agent 可从当前会话用 `create_session` 创建全新子会话，显式指定 playground 为 `workspace`、`worktree: false`；无需用户切换项目。不要派共享源码工作区的普通 subagent。
- 只交付任务和输出要求，不传父会话、源码路径、开发 Skill、示例路径或参考 IR。让子会话只依据已安装的 CLI、随包说明和 Skill 作答，返回实际命令和所要求的结果；包级任务按统一规范交付并分别评审 JSON IR、SVG 和 Canvas PNG，失败时报告卡点。
- 指定工作目录不限制文件读取。若要求子会话无法访问源码或外部资料，应在权限受限的账户或容器内运行 agent 本身，并限制相应文件、网络和工具访问；不要把同级目录当作沙箱。
