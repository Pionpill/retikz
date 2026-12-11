# Skill 归属、分发与 CLI 本地渲染

> **状态：全仓长期架构设计。** 本文约定包、Skill 和 CLI 的职责；按需下载与查询是目标能力，不代表当前 CLI 已实现相应命令。
>
> 关联：[包职能设计](./package-responsibility-design.md) · [包拓扑](./package-topology.md)

## 1. 职能划分

### 功能包拥有自己的 Skill

各功能包在自己的 `skills/<name>/SKILL.md` 下维护面向使用者的技术指导，示例和参考资料就近存放。例如，Plot 的数据与 mark 用法归 Plot，Kernel 节点、锚点和路径用法归 Core。没有独立指导内容的包不必建立空目录。Skill 解释当前包的公开能力，不另行定义 schema，也不将下游产品的风格和意图识别规则写入技术约束。

Skill 目录及其引用的资源随所属 npm 包一起发布。用户安装哪个版本，就获得哪个版本的说明；CLI 不复制各包的正文。验收以实际安装包为准：入口可读，示例与相对引用在离开源码仓库后仍可用。随包分发不等于自动注册到用户的 Agent 宿主。

### CLI 统一查找，按需获取

CLI 是跨包入口。它根据待查询的能力或待渲染 IR 所需的 provider，确定对应的功能包。优先查找当前项目可解析、版本相容的本地安装；命中就直接使用，不重复下载。缺少时按需通过包管理器获取对应版本的 npm 包，一次取得实现与 Skill，不另从仓库默认分支下载可能不匹配的说明。

检索时先给出 Skill 名称、描述、来源包和实际版本；选中后再读正文，并保留入口位置，以便读取相对引用。涉及多个包时组合读取各自的 Skill，而不是拼接一份全量提示词。找不到包、版本不相容、包没有 Skill、包未提供所需渲染能力，是不同结果：不能用另一版本的说明代替，也不能把缺少说明误报为不能渲染。

### CLI 组装本地 SSR，不实现第二套引擎

本地 SSR 指在用户机器的 Node.js 进程中无浏览器地渲染，不要求启动 Web 服务。CLI 从实际解析到的包加载公开的 schema 和 provider，交给 Retikz 校验、编译为 Scene，再调用相应渲染后端导出 SVG 或 PNG。CLI 负责能力装配、输入输出和诊断；布局、路由和绘图语义仍由原包负责。Skill 是供 Agent 阅读的资料，不是 provider，也不是渲染前置条件。

以 Kernel 为例：编写节点和连线时，从 Core 包读取 retikz-core Skill；导出时，CLI 使用对应版本的 Core、Reconciler 和 renderer 校验并渲染场景。渲染已有 IR 不要求加载 Skill。

## 2. 内容写法

功能包的综合示例统一命名为 `examples/showcase.json`。示例应尽量涵盖所属包的所有基础元素，用一张可运行的图展示它们如何配合。例如，Kernel 示例可以用节点表示参与者，用坐标标记途经点，用路径连接节点，再用作用域将它们编为一组。

示例不要求覆盖每个元素的所有属性，只写表达这张图所需的属性；完整字段、可选值和默认值以对应版本的 schema 为准。

### 两层 reference：从任务找到包，再从包找到组件

- CLI Skill 的 `references/packages.md` 写明该版 CLI 接入的包短名、npm 包名、各包负责的内容，以及可用于该包的脚本命令与调用示例。区分查询、校验和渲染：能查某个 schema 不等于已装配它的渲染 provider。这里说明 CLI 支持范围，不承诺用户本机已安装某包。
- 功能包 Skill 的 `manifest.json` 列出该包可查询的组件名和一句用途。入口正文链接到此表和可运行示例，不重复维护组件清单；表里不抄属性，不给仅供内部复用的类型分配查询名。
- CLI 的包说明以实际注册项为准；功能包的 JSON 清单同时供 Skill 阅读和 CLI 精确查询，不生成内容相同的 Markdown 表。解释和示例可以手写，名单不另维护。

## 3. 按包和名称查询 schema（目标设计）

### 命令命名与发现

统一使用 `retikz schema [<package> [<name>]]`。这是精确查询 IR 输入契约，不是查 CLI 帮助（`--help`），也不是按关键词匹配（`search`）。不增加同义命令；不使用裸 `retikz core node`，避免包名占用顶层命令空间。首期只接 Core。`core` 表示功能包 `@retikz/core`，不是 Kernel 分组；参数使用目录中列出的小写短名，精确匹配，不猜测、不模糊回退。

| 调用                      | 成功时返回                                                                                                             | 不返回                                      |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `retikz schema`           | `packages`：CLI 支持查询的包，每项含 `name`（如 `core`）、`packageName`（如 `@retikz/core`）、`description`            | 不加载元素定义，不列 npm 上任意包           |
| `retikz schema core`      | `packageName`、实际解析的 `version`、`schemas`（按名称排序，每项为 `{ name, description }`）                           | 不返回整份 Scene 或任何元素正文             |
| `retikz schema core node` | `packageName`、`version`、`name: "node"`、`description`、`schema`（Node 的输入 JSON Schema，保留字段说明、约束和引用） | 不返回渲染图、不校验用户 IR、不夹带无关元素 |

默认成功时将上述数据作为 JSON 写到 stdout；加 `--json` 时，同一数据放在现有机器回执的 `data`，`command` 为 `schema`。命令按当前安装版本读取，查询单项不意味着展开每个递归对象。当前可从公开 Zod schema 导出并保留本地 `$defs`；将来消费[版本化 schema 分片](./schema-design.md)时，跨片引用必须能定位到同一包版本的目标，不能把无基址的相对引用原样丢给调用方。

### 包与 Skill 的职责

CLI Skill 教「怎样查」；功能包 Skill 列出当前版本可查的名字与一句用途，不复制字段表。查询目录及其到实际输入 schema 的映射由功能包拥有，CLI 按公开目录分发，不扫描源码、不从用户输入拼接导出名。Core 首批查询项如下：

| 查询名       | 查询内容                     |
| ------------ | ---------------------------- |
| `coordinate` | 可供其它元素引用的命名坐标点 |
| `node`       | 节点文字、位置、形状与样式   |
| `path`       | 路径步骤、端点、箭头与标签   |
| `scene`      | 场景根结构、版本和子元素     |
| `scope`      | 组织子元素的作用域与局部坐标 |

例如，Agent 从 Core Skill 知道 `node` 后可直接执行 `retikz schema core node`，不用先跑两次列表命令。返回的是节点片段的输入契约；Agent 据此生成节点 JSON，放入 scene，再执行 `render`。不知道可用名称时才逐层列目录。

### 组件名从哪来：包发布可执行查询的白名单

功能包在包根的固定路径 `skills/retikz-<包短名>/manifest.json` 提供组件清单，不另设 exports 别名。它是查询目录，不是[版本化 schema 分片](./schema-design.md)本身。分片的 `provides` 说明文件定义了哪些类型；只有 `components` 的键才是面向用户的查询名。两者不等同。以 Core 为例，下面是索引节选：

```json
{
  "components": {
    "node": {
      "description": "节点文字、位置、形状与样式",
      "schema": "NodeSchema"
    }
  }
}
```

1. CLI 先精确匹配自己支持的包短名，再解析本地相容版本。例如 `core` 映射到 `@retikz/core`，从该安装包根目录的 `skills/retikz-core/manifest.json` 读取索引；不从输入猜 npm 包名。
2. 未传组件名时，仅从 `components` 输出名称与简介；传入时，仅按原字符串查找自有键。当前命中后才从该包公开入口读取条目声明的 schema，从实际 Zod 输入契约生成自包含的 JSON Schema；将来静态分片发布后可改为读取条目声明的引用，不把用户输入拼进文件路径、导出名或 JSON Pointer。不把大小写、近似拼写或内部类型名当成别名。
3. 发布验证使用打包后的文件：确认 Skill 相对链接和CLI 按固定路径都能解析到同一份清单，并逐项验证可查询。已知条目的目标损坏是包产物错误，不是用户输错组件名。

因此，已有包新增组件只需随包更新索引和对应 schema，无需改 CLI 的组件列表。这个名单只限制**查询参数**；生成的 IR 是否合法，仍由 `retikz validate` 判断。

### 失败与恢复

| 情况                                                   | 退出码 / 诊断码           | 调用方下一步                                                                          |
| ------------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------- |
| 包不在 CLI 查询目录，如首期查询 `retikz schema plot`   | 2 / `UNKNOWN_PACKAGE`     | 提示 `retikz schema` 查看支持的包；不尝试下载拼错或未接入的包                         |
| 包已支持，但执行查询时不能解析匹配版本                 | 4 / `PACKAGE_UNAVAILABLE` | 指明所需 npm 包及原因；不要误报为包内没有此元素                                       |
| 包存在，查询名不在其目录，如 `retikz schema core line` | 2 / `UNKNOWN_SCHEMA`      | 指明包名与错误的查询名，提示 `retikz schema core` 获取实际列表；不返回最相似的 schema |
| 多余位置参数或不适用的选项                             | 2 / `ARGUMENT`            | 显示本命令用法                                                                        |
| 目录声明了查询项，但实现无法导出其 schema              | 1 / `INTERNAL`            | 报告包、版本和查询项，这是包的实现错误，不提示用户改 IR                               |

默认错误写 stderr，stdout 不写半份结果；`--json` 时 stdout 只写一个失败回执。例：

```json
{
  "receiptVersion": 1,
  "command": "schema",
  "ok": false,
  "errors": [
    {
      "code": "UNKNOWN_SCHEMA",
      "message": "Unknown schema 'line' in @retikz/core. Run 'retikz schema core' to list schemas."
    }
  ],
  "warnings": [],
  "artifacts": []
}
```

**当前实现：** Core 已接入三级查询；查询已安装包，不负责下载。原来的 `retikz schema kernel` 改用 `retikz schema core scene`。版本化静态分片仍为后续设计。
