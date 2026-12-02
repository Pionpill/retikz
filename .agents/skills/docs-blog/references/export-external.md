# 外站转换流程

将已定稿的 `apps/docs/src/modules/docs/contents/blog/<section>/<slug>/index.<lang>.mdx`（默认 `zh`）转换为 `.markdown/<slug>/content.md`（双语用 `content.zh.md` / `content.en.md`）与同级独立 SVG。转换不修改源 demo，也不执行上传或发布。

## 1. 捕获真实 SVG

1. 用 `git check-ignore` 确认 `.markdown/<slug>` 已被忽略。
2. 从正文 `<ComponentPreview>` 按出现顺序提取并去重主 demo ID。
3. 复用当前工作区 docs 服务（读取实际端口，不写死），通过真实浏览器 DOM 测量后导出 SVG（需要 Node 22+ 与本地 Chrome / Edge）：
   ```bash
   node .agents/skills/docs-blog/scripts/grab-svg.mjs --url <actual-blog-url> --out .markdown/<slug> --demos <comma-separated-demo-ids>
   ```
   无法运行脚本时，可用预览器自带 Download SVG。
4. 若双语图内文字不同，分别输出 `X.zh.svg` / `X.en.svg`。检查导出 SVG 中的 CSS `var(...)` / `currentColor` 是否已解析为独立可用颜色；未解析时在导出副本中固化实测色值（不改源 demo）。

## 2. Markdown 转换映射

| 源内容                  | 外站输出                                                          |
| ----------------------- | ----------------------------------------------------------------- |
| `frontmatter`           | `title` 转 H1，`description` 转引言，`date` / `tags` 放文末元数据 |
| `<ComponentPreview>`    | 同目录相对路径 SVG 图片，`alt` 说明观察重点                       |
| 站内路由                | 补全绝对部署地址 `https://pionpill.github.io/retikz`              |
| `<Comparison>`          | 保留与主线相关的对照内容，改普通 Markdown                         |
| 站内 UI 操作说明        | 注明为 retikz 文档站功能，补足外站阅读语境                        |
| 代码围栏、`<br />`      | 保留语言标记与有效换行                                            |
| 未支持的自定义 MDX 组件 | 报告具体组件与内容，不静默丢弃                                    |

文末与正文分隔，保留标题、摘要、日期、标签、原文链接与正文引用清单。

## 3. 验证

核对无 frontmatter / 未转换 JSX 残留、代码块完整、图片路径存在、SVG 脱离站点样式后字体/颜色/边界正常、站内链接已绝对化、外链原样保留。
