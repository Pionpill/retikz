# Demo、Controls 与尺寸测量

编写 `<ComponentPreview>`、交互 `controls`、多文件渐进快照或调整预览尺寸时读取。

## `ComponentPreview` 文件与源码契约

- **单文件双语**：主 demo 与 MDX 同目录。含本地化展示文案的新图统一用 `<name>.tsx` + `<name>.i18n.ts`，不为 zh / en 复制两份组件：
  - `<name>.tsx` 默认导出接收 `lang?: Lang` 的 React FC，通过 `const i18n = <name>I18n[lang ?? 'zh']` 读文案。
  - `<name>.i18n.ts` 导出 `<name>I18n: Record<Lang, ...>`（不追加 `Labels` 后缀），图内与同级 controls 共用该字典。
  - MDX 写 `<ComponentPreview files="<name>" />`，宿主自动传入 `lang`（`*.demo.tsx` / `*.zh.demo.tsx` 仅作既有兼容，新图不创建）。
- **`mode`、`hideCode` 与 `type`**：
  - 显式 `hideCode={true/false}` 强制控制；未传时，带 controls 或 `mode="simple"` 默认收起源码，其他默认展开。
  - 叙述图与常规静态图使用 `mode="simple"`（无边框、无内边距、按图自然高度展示，不写 `size` 与多余 `hideCode`，仅左下角保留源码 / `?` / 下载 / 放大），并设 `type="flow"`（`FlowDiagram` / `FlowLayout` / `FlowEntities` / `FlowRelations`）、`type="code"`（`TypeBlock` / `FunctionBlock` / `ClassBlock` / `ObjectBlock` / `InstanceBlock`）或 `type="illustration"`（其他叙述图）。可复制组件用法 demo 不设 `type`。
- **拆出纯预览文件**：可查看源码的 demo 若入口含 controls、尺寸测量或源码派生包装，将纯图形 JSX 拆到 `<name>.preview.tsx` 并在 `files` 中通过 `defaultSourceFile` 默认选中它。
- **源码派生（IR / Vanilla）**：
  - 静态 demo 自动静态执行派生 Source IR 与 Vanilla 代码（保持上层 authoring 语义，不暴露 lower 后的 `base`）。
  - 带 controls 的 demo 用 `defineControlledPreview(previewControlContract, render)` 复用同一份 JSX：画布读实时值，源码视图读 `canonicalValues` 稳定基线：
    ```tsx
    import { defineControlledPreview } from '@/modules/docs/preview';

    export const previewControls = exampleControls;

    const controlledPreview = defineControlledPreview(previewControlContract, values => (
      <Layout>{/* 使用 values */}</Layout>
    ));

    export const previewSource = controlledPreview.source;
    export default controlledPreview.Component;
    ```
  - 仅使用 hook / Effect / Preview Context 且无法抽纯函数的 demo 才导出 `export const previewSource = { deriveIR: false } satisfies PreviewSourceConfig;`，必要时补 `previewIR`、`<name>.ir.json` 或 `<name>.vanilla.ts`。
- **数据文件**：大型数据集不内联到图组件，放同级 `<demo>.data.ts`（多数据集 `<demo>.<dataset>.data.ts`）并列入 `files`。
- **宿主边界**：renderer、主题、全屏、重置与代码视图是宿主自带能力，普通组件页不重复做对应 controls。

## Controls 设计与契约

写 controls 前先明确：**任务**（理解什么能力）、**主体**（观察哪个对象）、**不变量**（位置/参照/取景哪些固定）、**变量**（哪些公开 API 变化肉眼可见）。

- **组织与面板**：
  - 同一功能节内、同结构下的连续参数与样式优先合并为一个 playground；不同 JSX 结构、组合关系或错误行为保留独立 demo。
  - 默认 `presentation: 'panel'`。单组平铺（无 `label`、无 `defaultCollapsed`）；两组以上按能力所有者或视觉对象分 section（如“节点 A / 节点 B”“主体 / 标签 / 阴影”），不按控件类型分组。
  - 含只读行数据 `table` 时（Plot 行数据 demo 默认展示，数据放 `*.data.ts`），数据 section 置顶；仅作背景不变量时设 `defaultCollapsed: true`；视口默认显示 5 行正文。
  - 用 `visibleWhen` 隐藏当前分支无效的字段；只收录与当前任务强相关、变化可见的属性，不追求 API 覆盖率。
  - 中文面板全量中文化（title、section、字段/选项/preset label 与提示文字），全部放在同级 `<name>.i18n.ts`，不另建 `*.en.controls.ts`；API 与枚举的 `value` 保持源码原值。
- **Contract 导出**：每个 controls 模块显式导出 `previewControlContract`（双语导出按 `Lang` 读取 i18n 的工厂）：
  ```ts
  import type { PreviewControlContract } from '@/modules/docs/components/component-preview/author';

  export const previewControlContract = {
    controls: exampleControls,
    canonicalValues: { distance: 80 },
    relatedApis: ['Node.position'],
  } satisfies PreviewControlContract;
  ```
  `canonicalValues` 须覆盖全部字段（作为截图、测试与 Reset 基线）；`presets` 只收有明确用户语义的完整状态。

## 功能 Demo 视觉语义

demo 含坐标、引用、边界、控制柄或测量辅助线时统一编码：

| 元素                   | 编码                                                      |
| ---------------------- | --------------------------------------------------------- |
| 主要对象               | 页面主强调色（同一 demo 通常只用一个）                    |
| 次要但真实的关系       | 灰色实线、常规线宽                                        |
| 实际不存在的教学辅助   | `gray` dotted：`dashPattern={[1, 4]}` + `lineCap="round"` |
| 真实但降级的对象或边界 | 灰色 dashed                                               |
| 文字                   | 主体默认色，辅助标注用灰色                                |

- 参考线用 `gray`（弱化时 `strokeOpacity: 0.6–1`），核对明暗主题可辨性；不混用 dotted（虚拟辅助）与 dashed（真实降级对象）。
- 非 `<Path>` / `<Step>` 专题优先用 `<Draw way={['A', 'B']} />`；引用 `id` 用大写 `A/B/C`，可见标签用小写 `a/b/c`；坐标数值放正文、caption 或边标注，不塞进 Node 主体。
- 需要引导用户“操作什么、看哪里”时，用 `<ComponentPreview caption="..." />`，不在 MDX 手写灰色 span。

## 预览尺寸与取景测量

会改变位置、尺寸、旋转、阴影或描边的交互 demo 使用固定 `viewBox`，保持 1 user unit = 1 CSS px，避免主体漂移或缩放。

`mode="simple"` 按图自然高度渲染，不设 `size`、无需运行 `check:figure-size`。调整 `default` / `showcase` / 带 controls 预览的 `size` 或面板宽度前，在 ~1440px viewport 的真实页面运行实测脚本（只接受 `--url` 及可选 `--figure` / `--browser`，无 `--help`）：

```bash
pnpm --filter @retikz/docs run check:figure-size --url http://localhost:<port>/<route> --figure <demo>
```

- 脚本按图形高度 + 40px 定基准档位，并在默认 25% 与双倍 50% 面板宽度间评估溢出；仅当 `zh`/`en` 均建议 50%、形成有效两列且未压缩图形时才采用 `defaultSize: 50`。
- `size` 只管纵向高度；横向裁切先调图形 `bounds` / `viewBox` / 输出宽度。常规四边留白约 12px，有顶部悬浮控件时顶部额外留 ~40px。懒加载漏采时滚动挂载后在浏览器人工核对。

## 多文件与渐进快照（教程 / 复杂示例）

体量大或跨步演进的 demo 可拆成附加源码子文件传入 `files={[...]}`（第一项必须为主 demo）：

| 类别       | 命名                                       | 用途               | diff 行为         |
| ---------- | ------------------------------------------ | ------------------ | ----------------- |
| 步内子文件 | `<主demo名>.<subName>.tsx`（不带 `.demo`） | 随步演进的子快照   | 自动与上一步 diff |
| 共享子文件 | 独立名 `<name>.tsx`                        | 跨步不变的基础设施 | 不 diff           |

- 步内子文件必须是**自包含快照**（不 `import` 上一步子文件），以便自动 diff 生效。
- 主 demo 设 `{ file: 'step-02', diffFrom: 'step-01' }` 后，同前缀步内子文件自动配对 `<主 diffFrom>.<subName>.tsx`；跨名配对显式用 `{ file, diffFrom }`。
