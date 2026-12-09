---
description: Layout 容器通过单个 guides 属性显式绘制局部排版辅助框；复用求解产物，未引用时不打包绘制实现。
keywords: layoutGuides、guides、LayoutArtifact、辅助框、FlexLayout、GridLayout、OverlayLayout、tree-shaking
---

# ADR-002：按容器启用 Layout 排版辅助框

- 状态：Accepted（2026-12-07，已实现）
- 提案日期：2026-12-07
- 关联：[Layout v0.1 roadmap](../../../roadmaps/layout/v0.1.md) · [Layout 包家族](./001-layout-package-family.md) · [Layout 架构](../../../architecture/layout-library-design.md) · [Kernel 元素参与策略](../../../../../kernel/_notes/decisions/v0.5/096-paint-only-composite-scope.md) · [Kernel ADR-090：删除通用 Inspect](../../../../../kernel/_notes/decisions/v0.5/090-remove-inspect.md)

## 背景与目标

两个子项之间的空白可能来自固定 gap，也可能来自剩余空间分配；一个没有子项的 Grid 轨道甚至没有可描边的图形。作者需要看到容器实际解出的几何，而不是根据渲染结果猜测排版。辅助框应能单独打开在某个嵌套容器上，不要求所有使用 Layout 的应用都携带绘制代码。

## 决策

由 `@retikz/layout` 将现有 `LayoutArtifact` 投影为容器局部坐标中的普通 Core 图元。辅助内容在该容器的内容之上绘制，遵循容器与祖先的变换、裁剪及正常层叠顺序。不重新运行 solver，不从屏幕坐标反推布局，也不恢复 Inspect 的目标选择、只读辅助帧或世界坐标查询。

| 容器         | 默认绘制的排版事实                                             |
| ------------ | -------------------------------------------------------------- |
| 三种布局共有 | 容器分配框、内容框及直属子项槽位；槽位不代表子图形的可见轮廓。 |
| Flex         | 行范围；区分固定 gap 与分配剩余空间形成的间隔。                |
| Grid         | 行列轨道（含空轨道）、轨道间距，以及跨轨子项的完整槽位。       |
| Overlay      | 对显式定位的子项标出目标点和槽位锚点；对齐放置不虚构定位点。   |

## 公开契约

Layout 根入口导出 `layoutGuides`。Flex、Grid、Overlay 容器均接受同一个可选运行时属性 `guides`；不接受布尔值。函数简写只覆盖当前实例；显式指定 subtree 时，后代布局继承同一绘制函数。React 与 Vanilla 只是同一契约的两种写法：

```tsx
import { layoutGuides } from '@retikz/layout';
import { GridLayout } from '@retikz/layout-react';
import { gridLayout } from '@retikz/layout-vanilla';

<GridLayout guides={layoutGuides} />;
gridLayout({ guides: layoutGuides });
```

`LayoutGuides` 的形态为 `(artifact: LayoutArtifact, appearance: Readonly<{ color: CssColorValue }>) => ReadonlyArray<IRChild>`：同步只读地消费当前容器的产物，返回本地辅助图元；空数组表示不绘制。颜色来自实例有效主题的分类色板，未覆写颜色的层在同一容器共用一个颜色；固定 gap / margin 和 padding 使用相反方向的线纹，分配空间只画虚线框。内置值与调用方提供的投影走同一路径，不注册、不接收编译上下文。通过 Core 直接编译时，同一容器可绑定运行时输入 `{ guides: layoutGuides }`；该对象与函数均不写入持久化 Layout IR。

根入口新增以下 API；React、Vanilla 和实例运行时输入统一将 `guides?: LayoutGuides` 扩为 `guides?: LayoutGuideInput`。

```ts
/** 默认只覆盖当前实例，subtree 向后代布局提供同一绘制函数 */
export type LayoutGuideInput = LayoutGuides | Readonly<{ draw: LayoutGuides; scope?: 'self' | 'subtree' }>;

/** 可独立开启和着色的默认绘制层 */
export type LayoutGuideLayer =
  'padding' | 'margin' | 'gap' | 'distributed' | 'tracks' | 'lines' | 'bounds' | 'slots' | 'position';

/** 默认辅助框的图层开关与配色配置，未指定的层沿用 base */
export type LayoutGuideOptions = Readonly<{
  base?: 'all' | 'none';
  layers?: Partial<Record<LayoutGuideLayer, boolean | Readonly<{ color: CssColorValue }>>>;
}>;
export function createLayoutGuides(options?: LayoutGuideOptions): LayoutGuides;
```

scope 默认 self，非法作用域或非函数 draw 为 Core 契约错误。subtree 在测量和布局各源子项前绑定 Layout 私有 Context 键。中间组件无需转发；self 覆盖不影响更深后代，subtree 覆盖仅影响该分支。每个容器使用自身的产物与主题色，不继承祖先几何。见 [Kernel ADR-097](../../../../../kernel/_notes/decisions/v0.5/097-composite-subtree-context.md)。

base 默认 all；未指定的层沿用 base。true 使用实例颜色，false 跳过该层，颜色对象开启该层并覆盖主题色；没有对应几何的层不产生图元。原有 layoutGuides 等价于无参数工厂结果。

普通布局入口不依赖默认投影实现。支持 ESM tree-shaking 的生产构建中，仅使用普通容器时，应用产物不含默认绘制代码和配色，包括异步 chunk。已导入并在运行时切换 `enabled ? layoutGuides : undefined` 属于已使用该能力，关闭显示不等于从包中移除。

## 行为、失败语义与兼容性

- 缺省或传入 `undefined` 时使用最近的祖先绑定，没有绑定时不绘制，现有 IR、布局和绘图输出不变。开启时可以改变 Scene 的绘制内容，但不改变尺寸贡献、allocation、布局 artifact、主内容的边界或命中目标。辅助图元不作为 LayoutItem 或独立交互目标。
- SVG、Canvas 与静态导出消费同一绘制结果：打开辅助框的图显式包含标记；只序列化源 IR 再编译，则没有这些运行时标记。更新或移除子树绑定时，受影响的后代改用最近仍有效的画法或移除旧标记，不影响其他分支。
- 没有成功布局就没有可解释的 artifact，不显示推测结果。投影抛错或返回无效图元时沿正常编译失败路径报告，不静默省略；不引入辅助框专用诊断或降级通道。
