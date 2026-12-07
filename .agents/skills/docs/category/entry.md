# 入口页（简介 / 快速开始 / 更新日志）

- **简介（`introduction`，`beginner`）**：用 `description` 和首段交代解决的问题、适用对象、边界与代表性结果；面向独立发布包或模块组时，首段后配一张 `PackageBlock` / `ModuleBlock` 结构总览图（`mode="simple" type="code"`，仅画真实上游依赖与代表子模块，无上游依赖则省略左侧上游卡）；按能力组织少量章节并说明与相邻方案的选择关系；不复制根页全部目录、API 清单或内部架构。
- **快速开始（`get-start`，`beginner`）**：主线为 `必要前提 → 安装与使用 → 最小结果说明 → 延伸阅读`。双宿主用 `PackageManagerInstall` + React / Vanilla `DocTabs`，每端闭合 import、挂载/调用与可观察结果；无宿主差异的纯 TypeScript 工具直接给共同入口。过程只引入完成首例必需的概念。
- **更新日志（`changelog`，不设难度）**：沿用已有发布数据与渲染组件，不为凑文件新增空 MDX；按版本写变化与用户影响，必要时补充技术细节和文档链接。
