import { translateLayoutApiReference } from './layout.en';

/** 布局组件公开说明的受审阅英文翻译 */
const translations: Readonly<Record<string, string>> = {
  '声明一维弹性布局容器的 React 组件，按主轴方向排列子项并支持换行、伸缩与对齐':
    'React component that arranges flex items along a main axis with wrapping, growth, shrinking and alignment',
  '`FlexLayout` 的组件属性，继承 `FlexLayoutOptions` 的容器尺寸、主轴方向、换行、间距、对齐与辅助参考线配置':
    'Props for `FlexLayout`, inheriting container size, main-axis direction, wrapping, gaps, alignment and guides from `FlexLayoutOptions`',
  '可直接放入 `@retikz/react` 的 `<Layout>` 或其他布局子项中；直属子元素须使用 `FlexLayoutItem` 包裹':
    'Place it inside `<Layout>` from `@retikz/react` or inside another layout item. Wrap each direct child in `FlexLayoutItem`',
  '可选的自定义来源元数据，由 React 收集器透传并在场景归一化时原样保留，不进入持久化 IR':
    'Optional source metadata passed through by the React collector and preserved during scene normalization. It is not part of the persistent IR',
  '弹性布局的直属子元素，每项必须为 `FlexLayoutItem`（支持数组与 `Fragment`，自动忽略空值和布尔值）':
    'Direct children must be `FlexLayoutItem` elements. Arrays and `Fragment` are supported; nullish values and booleans are ignored',
  '声明弹性布局的单个直属子项，必须作为 `FlexLayout` 的直接子元素使用':
    'Declares one flex item as a direct child of `FlexLayout`',
  '`FlexLayoutItem` 的组件属性，包含弹性子项的基础尺寸、伸缩系数、尺寸上下限、外边距与交叉轴对齐配置，以及内容来源':
    'Props for `FlexLayoutItem`, including basis, growth and shrink factors, size limits, margins, cross-axis alignment and content source',
  '通过 `children` 传入恰好一个可绘制 JSX 元素，或通过 `ir` 直接传入已构建的 Core IR 节点，\n并在属性上配置该子项的伸缩比例、尺寸范围与对齐方式':
    'Pass exactly one drawable JSX element via `children` or a prebuilt Core IR node via `ir`. Set flex factors, size limits and alignment on the item',
  '当前子项在弹性布局容器内的稳定标识，对应 IR 的 `key` 字段；省略时由布局引擎按位置自动生成，不会读取 React 保留的 `key` 属性':
    'Stable identifier within the flex container, mapped to the IR `key`. If omitted, the layout engine generates a positional key without reading React’s reserved `key` prop',
  '被直接渲染在 `FlexLayout` 之外时抛出': 'Thrown when rendered directly outside `FlexLayout`',
  '放入当前布局槽位的单个可绘制 JSX 子元素（如 `<Node>`、`<Scope>` 或嵌套布局），与 `ir` 互斥':
    'A single drawable JSX child in this slot, such as `<Node>`, `<Scope>` or a nested layout. Mutually exclusive with `ir`',
  '直接传入已构建的 Core IR 子图形节点，与 `children` 互斥':
    'A prebuilt Core IR node for this item. Mutually exclusive with `children`',
  '创建弹性布局容器的 Vanilla 嵌入输入': 'Creates a Vanilla embed for a flex container',
  '传给 `flexLayout` 的弹性布局容器配置，继承 `@retikz/layout` 的容器箱体、主轴方向、换行、间距与对齐选项，并支持辅助参考线与 Vanilla 子项输入':
    'Options for `flexLayout`. Inherits box sizing, main-axis direction, wrapping, gaps and alignment from `@retikz/layout` and accepts guides and Vanilla items',
  按声明顺序排列的弹性布局直属子项列表: 'Direct flex items in declaration order',
  "布局辅助参考线绘制配置；可直接传入绘制函数，或指定作用范围（默认仅作用于当前容器，设为 `'subtree'` 时同时覆盖后代布局）":
    "Layout guides. Pass a drawing function or an options object; `scope` defaults to `'self'` (this container only), and `'subtree'` also covers descendant layouts",
  '容器箱体、主轴方向、换行、间距、对齐、辅助参考线及直属子项配置':
    'Container box, main-axis direction, wrapping, gaps, alignment, guides and direct items',
  '可选的自定义来源元数据，会在场景归一化时原样保留供上层消费，不进入持久化 IR':
    'Optional source metadata preserved during scene normalization for downstream consumers and excluded from persistent IR',
  '可直接加入场景或父级布局的 `InputEmbed` 对象': 'An `InputEmbed` that can be added to a scene or parent layout',
  '传给 `flexLayout` 的弹性布局子项配置，保留 `IRFlexLayoutItem` 的伸缩与对齐字段，并将 `child` 放宽为任意 Vanilla 子图形输入':
    'Item options for `flexLayout`. Retains the flex and alignment fields of `IRFlexLayoutItem` and accepts any Vanilla drawing input as `child`',
  '放入当前布局槽位的单个子图形输入（如节点、路径、作用域或嵌套嵌入组件）':
    'One drawing input for this slot, such as a node, path, scope or nested embed',
  '弹性布局的 Vanilla 嵌入适配器': 'Vanilla embed adapter for Flex',
  '在场景归一化阶段将 `FlexLayoutOptions` 中的直属子项转换为 Core IR，生成弹性布局复合节点，\n同时注册 `flexLayoutProvider`、汇总子级依赖并转发 `guides` 等运行时输入':
    'During scene normalization, converts direct items in `FlexLayoutOptions` to Core IR, creates the flex composite, registers `flexLayoutProvider`, collects child dependencies and forwards runtime inputs such as `guides`',
  '创建 Flex 布局的源 IR 对象，保留调用方省略的可选字段与简写形式':
    'Creates Flex source IR, preserving omitted optional fields and shorthand',
  '供 `createFlexLayout` 使用的输入配置，省略固定的 `namespace` 与 `type` 字段，其余可选字段在 Schema 解析阶段补全默认值':
    'Input to `createFlexLayout` without the fixed `namespace` and `type` fields. Schema parsing supplies defaults for omitted optional fields',
  'Flex 容器与子项配置，省略的可选字段在 Schema 校验解析时补全默认值':
    'Flex container and item configuration. Schema parsing supplies defaults for omitted optional fields',
  '包含布局命名空间与 `flexLayout` 类型的 `IRFlexLayout` 对象':
    'An `IRFlexLayout` object with the layout namespace and `flexLayout` type',
  '布局包在声明校验、几何求解与编译阶段抛出的结构化错误':
    'Structured error thrown by Layout during input validation, geometry solving or compilation',
  创建布局包结构化错误实例: 'Creates a structured Layout error',
  '包含错误码、错误描述与可选上下文详情的配置项': 'Error code, message and optional context',
  'Flex 布局编译产出的可序列化布局几何数据': 'Serializable geometry produced by compiling a Flex layout',
  'Flex 容器主轴剩余空间分配方式取值': 'Distribution of remaining space along the Flex main axis',
  'Flex 布局容器的可序列化源 IR 类型': 'Serializable source IR for a Flex container',
  '容器直属的 Flex 子项列表，按输入顺序决定绘制层级与分行次序':
    'Direct flex items in input order, which determines painting and line wrapping order',
  'Flex 布局子项的可序列化源 IR 类型': 'Serializable source IR for a flex item',
  '布局容器单轴尺寸策略的持久化 IR 类型': 'Persistent IR for a container’s sizing policy along one axis',
  '布局容器双轴尺寸策略的持久化 IR 类型': 'Persistent IR for a container’s sizing policies along both axes',
  'Flex、Grid 与 Overlay 三类布局编译产物的判别联合类型':
    'Discriminated union of Flex, Grid and Overlay compilation artifacts',
  '布局容器运行时 `guides` 选项的输入形式': 'Runtime input for a layout container’s `guides` option',
  '可直接传入绘制函数（仅作用于当前容器），或传入配置对象以控制是否将同一绘制函数透传至后代布局容器':
    'Pass a drawing function for this container alone, or use a configuration object to share the function with descendant layouts',
  内置布局辅助框支持独立开关与着色的可视化图层名称:
    'Built-in guide layers that can be enabled and colored independently',
  '传给 `createLayoutGuides` 的图层开关与配色配置': 'Layer visibility and color settings for `createLayoutGuides`',
  "未在 `layers` 中单独指定的图层的默认启停基准；`'all'` 默认全部开启，`'none'` 默认全部关闭":
    "Default visibility for layers not listed in `layers`: `'all'` shows all unlisted layers and `'none'` hides them",
  '按图层单独覆写显示状态或颜色；`true` 启用并沿用容器主题色，`false` 隐藏该层，传入 `{ color }` 则启用并覆盖该层颜色':
    'Override visibility or color by layer. Use `true` for the container theme color, `false` to hide the layer or `{ color }` to show it in a custom color',
  '仅在编译期运行时调用，将返回的辅助图元叠加绘制在布局内容上方':
    'Runs only during compilation and draws the returned guides over the layout content',
  '当前布局容器的编译产物，包含容器边界、子项槽位、行轨与间距等几何数据':
    'The current container’s compilation artifact, including bounds, item slots, lines, tracks and spacing',
  '当前容器分配到的辅助线外观配置，包含从主题色板选取的默认着色 `color`':
    'Guide appearance for this container, including the default `color` from the theme palette',
  叠加渲染在容器局部坐标系中的辅助图元列表: 'Guide elements drawn over the container in local coordinates',
  '构造 `RetikzLayoutError` 时传入的错误配置选项': 'Options for constructing `RetikzLayoutError`',
  'Flex 布局的复合组件定义，关联输入校验 Schema、编译管线与编译产物 Schema':
    'Flex composite definition linking the input schema, compilation pipeline and artifact schema',
  'Flex 容器的主轴排布方向': 'Direction of the Flex main axis',
  '向核心编译器注册 Flex 布局复合组件的依赖提供器': 'Dependency provider that registers Flex with the core compiler',
  'Flex 容器子项超出主轴空间时的换行策略': 'Wrapping policy for flex items that exceed the available main-axis space',
  子项在物理轴上的基础对齐方式: 'Basic item alignment along a physical axis',
  支持首行和末行基线的子项对齐方式: 'Item alignment including first and last baselines',
  容器在单条物理轴上的尺寸策略种类: 'Sizing policy for a container along one physical axis',
  '沿物理轴分配剩余空间的方式，拉伸作用于可伸展的行或轨道':
    'Distribution of free space along one physical axis; `stretch` applies to eligible lines or tracks',
  '预置的默认布局辅助框绘制函数，启用全部图层并使用当前容器的主题色着色':
    'Default guide function that enables all layers and uses the current container’s theme color',
  布局子项所属容器的种类标识: 'Kind of container that owns the layout item',
  内容超出容器分配区域时的视觉溢出策略: 'Visual overflow policy for content outside the container’s allocation',
  布局包用于区分错误类别的结构化错误码: 'Structured error codes for the Layout package',
  '创建内置的布局辅助框绘制函数，支持按图层控制显隐与自定义配色':
    'Creates a built-in guide function with per-layer visibility and color settings',
  '图层基准开关与按层覆写配置；省略时启用全部图层并统一使用当前容器的主题色':
    'Default layer visibility and per-layer overrides. When omitted, all layers are visible using the current container’s theme color',
  '可直接传入布局容器 `guides` 选项的 `LayoutGuides` 绘制函数':
    'A `LayoutGuides` function for the container’s `guides` option',
  '声明二维网格布局容器的 React 组件，按行列轨道排布子项并支持跨行跨列与自动放置':
    'React component that arranges items in rows and columns with spanning and automatic placement',
  '`GridLayout` 的组件属性，继承 `GridLayoutOptions` 的容器尺寸、行列轨道、自动放置、重叠策略、间距、对齐与辅助参考线配置':
    'Props for `GridLayout`, inheriting container size, row and column tracks, automatic placement, overlap policy, gaps, alignment and guides from `GridLayoutOptions`',
  '可直接放入 `@retikz/react` 的 `<Layout>` 或其他布局子项中；直属子元素须使用 `GridLayoutItem` 包裹':
    'Place it inside `<Layout>` from `@retikz/react` or inside another layout item. Wrap each direct child in `GridLayoutItem`',
  '网格布局的直属子元素，每项必须为 `GridLayoutItem`（支持数组与 `Fragment`，自动忽略空值和布尔值）':
    'Direct children must be `GridLayoutItem` elements. Arrays and `Fragment` are supported; nullish values and booleans are ignored',
  '声明网格布局的单个直属子项，必须作为 `GridLayout` 的直接子元素使用':
    'Declares one grid item as a direct child of `GridLayout`',
  '`GridLayoutItem` 的组件属性，包含网格子项的行列起点与跨度、外边距及槽位对齐配置，以及内容来源':
    'Props for `GridLayoutItem`, including row and column starts and spans, margins, slot alignment and content source',
  '通过 `children` 传入恰好一个可绘制 JSX 元素，或通过 `ir` 直接传入已构建的 Core IR 节点，\n并在属性上配置该子项所在的行列位置、跨度及槽位内对齐方式':
    'Pass exactly one drawable JSX element via `children` or a prebuilt Core IR node via `ir`. Set the row, column, spans and alignment within the slot on the item',
  '当前子项在网格布局容器内的稳定标识，对应 IR 的 `key` 字段；省略时由布局引擎按位置自动生成，不会读取 React 保留的 `key` 属性':
    'Stable identifier within the grid container, mapped to the IR `key`. If omitted, the layout engine generates a positional key without reading React’s reserved `key` prop',
  '被直接渲染在 `GridLayout` 之外时抛出': 'Thrown when rendered directly outside `GridLayout`',
  '创建网格布局容器的 Vanilla 嵌入输入': 'Creates a Vanilla embed for a grid container',
  '传给 `gridLayout` 的网格布局容器配置，继承 `@retikz/layout` 的轨道定义、自动放置、重叠策略、间距与对齐选项，并支持辅助参考线与 Vanilla 子项输入':
    'Options for `gridLayout`. Inherits track definitions, automatic placement, overlap policy, gaps and alignment from `@retikz/layout` and accepts guides and Vanilla items',
  按声明顺序排列的网格布局直属子项列表: 'Direct grid items in declaration order',
  '容器箱体、行列轨道、自动放置、重叠策略、间距、对齐、辅助参考线及直属子项配置':
    'Container box, row and column tracks, automatic placement, overlap policy, gaps, alignment, guides and direct items',
  '传给 `gridLayout` 的网格布局子项配置，保留 `IRGridLayoutItem` 的行列定位与对齐字段，并将 `child` 放宽为任意 Vanilla 子图形输入':
    'Item options for `gridLayout`. Retains the placement and alignment fields of `IRGridLayoutItem` and accepts any Vanilla drawing input as `child`',
  '网格布局的 Vanilla 嵌入适配器': 'Vanilla embed adapter for Grid',
  '在场景归一化阶段将 `GridLayoutOptions` 中的直属子项转换为 Core IR，生成网格布局复合节点，\n同时注册 `gridLayoutProvider`、汇总子级依赖并转发 `guides` 等运行时输入':
    'During scene normalization, converts direct items in `GridLayoutOptions` to Core IR, creates the grid composite, registers `gridLayoutProvider`, collects child dependencies and forwards runtime inputs such as `guides`',
  '创建网格布局的可持久化输入节点，保留作者省略的字段与简写形式':
    'Creates a persistent grid input node, preserving omitted fields and shorthand',
  '调用 `createGridLayout` 创建网格布局输入时接受的作者配置，省略由工厂自动填充的命名空间与类型字段':
    'Options for `createGridLayout` without the namespace and type fields supplied by the factory',
  未填写的可选字段会在后续校验与解析阶段补齐默认值:
    'Validation and resolution supply defaults for omitted optional fields',
  网格容器及子项配置: 'Grid container and item configuration',
  '附带布局命名空间与 `gridLayout` 类型标识的网格布局输入对象':
    'Grid input with the layout namespace and `gridLayout` type',
  '网格布局编译产物的数据结构，记录容器边界、子项网格位置、轨道几何与间距片段':
    'Grid compilation artifact containing container bounds, grid positions, track geometry and spacing segments',
  网格布局容器的完整输入类型: 'Complete input for a grid container',
  '作者声明的直属网格子项，按绘制顺序排列': 'Direct grid items in paint order',
  网格布局子项的输入类型: 'Input for a grid item',
  网格单轴放置配置的输入类型: 'Placement along one grid axis',
  网格轨道定义的输入类型: 'Input for a grid track definition',
  网格轨道宽度定义的输入类型: 'Input for a grid track breadth',
  网格布局编译产物中单条已求解轨道的几何信息: 'Geometry of a single resolved track in the grid compilation artifact',
  网格布局单个坐标轴允许解析的显式与隐式轨道总数上限:
    'Maximum combined number of explicit and implicit tracks along one grid axis',
  网格布局完全自动定位子项的填充方向: 'Placement direction for fully automatic grid items',
  '网格布局在核心编译管线中的复合节点定义，关联输入校验模式、编译函数与产物校验模式':
    'Grid composite definition linking the input schema, compilation function and artifact schema',
  用于向核心编译器注册网格布局复合节点的依赖提供者: 'Dependency provider that registers Grid with the core compiler',
  行列起点均显式指定的子项发生区域重叠时的处理策略: 'Overlap policy for items with explicit row and column starts',
  '声明叠放布局容器的 React 组件，在同一内容区域内按对齐或局部坐标叠加排布多个子项':
    'React component that layers items in a shared content area using alignment or local coordinates',
  '`OverlayLayout` 的组件属性，继承 `OverlayLayoutOptions` 的容器尺寸、默认对齐与辅助参考线配置':
    'Props for `OverlayLayout`, inheriting container size, default alignment and guides from `OverlayLayoutOptions`',
  '可直接放入 `@retikz/react` 的 `<Layout>` 或其他布局子项中；直属子元素须使用 `OverlayLayoutItem` 包裹':
    'Place it inside `<Layout>` from `@retikz/react` or inside another layout item. Wrap each direct child in `OverlayLayoutItem`',
  '叠放布局的直属子元素，每项必须为 `OverlayLayoutItem`（支持数组与 `Fragment`，自动忽略空值和布尔值）':
    'Direct children must be `OverlayLayoutItem` elements. Arrays and `Fragment` are supported; nullish values and booleans are ignored',
  '声明叠放布局的单个直属子项，必须作为 `OverlayLayout` 的直接子元素使用':
    'Declares one overlay item as a direct child of `OverlayLayout`',
  '`OverlayLayoutItem` 的组件属性，包含叠放子项的对齐或绝对定位模式、偏移、层级、尺寸参与策略及外边距配置，以及内容来源':
    'Props for `OverlayLayoutItem`, including aligned or positioned placement, offset, stacking order, size participation, margins, and content source',
  '通过 `children` 传入恰好一个可绘制 JSX 元素，或通过 `ir` 直接传入已构建的 Core IR 节点，\n并在属性上配置该子项的对齐或定位模式、偏移量、绘制层级与容器尺寸参与策略':
    'Pass exactly one drawable JSX element via `children` or a prebuilt Core IR node via `ir`. Set alignment or position, offset, paint order and size participation on the item',
  '当前子项在叠放布局容器内的稳定标识，对应 IR 的 `key` 字段；省略时由布局引擎按位置自动生成，不会读取 React 保留的 `key` 属性':
    'Stable identifier within the overlay container, mapped to the IR `key`. If omitted, the layout engine generates a positional key without reading React’s reserved `key` prop',
  '被直接渲染在 `OverlayLayout` 之外时抛出': 'Thrown when rendered directly outside `OverlayLayout`',
  '创建叠放布局容器的 Vanilla 嵌入输入': 'Creates a Vanilla embed for an overlay container',
  '传给 `overlayLayout` 的叠放布局容器配置，继承 `@retikz/layout` 的容器箱体与默认对齐选项，并支持辅助参考线与 Vanilla 子项输入':
    'Options for `overlayLayout`. Inherits container box and default alignment settings from `@retikz/layout` and accepts guides and Vanilla items',
  按声明顺序排列的叠放布局直属子项列表: 'Direct overlay items in declaration order',
  '容器箱体、默认对齐、辅助参考线及直属子项配置': 'Container box, default alignment, guides and direct items',
  '传给 `overlayLayout` 的叠放布局子项配置，保留 `IROverlayLayoutItem` 的定位、偏移与层级字段，并将 `child` 放宽为任意 Vanilla 子图形输入':
    'Item options for `overlayLayout`. Retains the placement, offset and stacking fields of `IROverlayLayoutItem` and accepts any Vanilla drawing input as `child`',
  '叠放布局的 Vanilla 嵌入适配器': 'Vanilla embed adapter for Overlay',
  '在场景归一化阶段将 `OverlayLayoutOptions` 中的直属子项转换为 Core IR，生成叠放布局复合节点，\n同时注册 `overlayLayoutProvider`、汇总子级依赖并转发 `guides` 等运行时输入':
    'During scene normalization, converts direct items in `OverlayLayoutOptions` to Core IR, creates the overlay composite, registers `overlayLayoutProvider`, collects child dependencies and forwards runtime inputs such as `guides`',
  '创建叠放布局的可持久化输入节点，保留作者省略的字段与简写形式':
    'Creates a persistent overlay input node, preserving omitted fields and shorthand',
  '调用 `createOverlayLayout` 创建叠放布局输入时接受的作者配置，省略由工厂自动填充的命名空间与类型字段':
    'Options for `createOverlayLayout` without the namespace and type fields supplied by the factory',
  '作者声明的直属叠放子项，按稳定标识顺序排列': 'Direct overlay items in stable identity order',
  叠放容器及子项配置: 'Overlay container and item configuration',
  '附带布局命名空间与 `overlayLayout` 类型标识的叠放布局输入对象':
    'Overlay input with the layout namespace and `overlayLayout` type',
  叠放布局容器的完整输入类型: 'Complete input for an overlay container',
  叠放布局子项的输入类型: 'Input for an overlay item',
  叠放子项放置配置的输入类型: 'Placement settings for an overlay item',
  '叠放布局编译产物的数据结构，记录容器边界与各子项的定位和锚点解析结果':
    'Overlay compilation artifact containing container bounds, item positions and resolved anchors',
  叠放子项是否参与容器固有尺寸计算: 'Whether an overlay item contributes to the intrinsic size of its container',
  '叠放布局在核心编译管线中的复合节点定义，关联输入校验模式、编译函数与产物校验模式':
    'Overlay composite definition linking the input schema, compilation function and artifact schema',
  用于向核心编译器注册叠放布局复合节点的依赖提供者: 'Dependency provider that registers Overlay with the core compiler',
  叠放布局子项的放置模式: 'Placement mode for an overlay item',
  导致当前错误的原始异常或值: 'Original exception or value that caused this error',
  错误分类代码: 'Error classification code',
  与错误代码关联的结构化详情: 'Structured details associated with the error code',
  面向调用方的错误消息: 'Caller-facing error message',
};

/** 复用布局宿主词典，未收录说明仍阻止生成 */
export const translateLayoutComponentApiReference = (source: string): string => {
  if (!/[\u3400-\u9fff]/u.test(source)) return source;
  if (translations[source]) return translations[source];

  return translateLayoutApiReference(source);
};
