import { translateLayoutApiReference } from './layout.en';

/** 布局组件公开说明的受审阅英文翻译 */
const translations: Readonly<Record<string, string>> = {
  '默认只覆盖当前实例，subtree 向后代布局提供同一绘制函数':
    'Overrides this instance by default; subtree supplies the same drawing function to descendant layouts',
  '绘制当前容器（及 subtree 模式下的后代布局）辅助图元的投影函数':
    'Projection function drawing guide primitives for this container (and descendant layouts when scope is subtree)',
  '辅助绘制的作用范围；self 仅覆盖当前实例，subtree 同时向后代布局传递同一画法':
    'Scope of guide drawing; self overrides only this instance, while subtree passes the same drawing function to descendant layouts',
  可独立开启和着色的默认绘制层: 'Built-in drawing layers that can be enabled and colored independently',
  '默认辅助框的图层开关与配色配置，未指定的层沿用 base':
    'Layer visibility and color overrides for built-in guides; unspecified layers follow base',
  '未在 layers 中显式配置的默认层基准开关':
    'Default visibility baseline for layers not explicitly configured in layers',
  '按层覆写开关或指定独立颜色；true 复用实例主题色，false 跳过该层，颜色对象开启并覆盖主题色':
    'Per-layer toggle or color override; true uses the instance theme color, false skips the layer, and a color object enables and overrides its color',
  创建可按层开关和覆写颜色的默认布局辅助框绘制函数:
    'Create a built-in layout guide drawing function with per-layer visibility and color overrides',
  '图层基准开关与按层配色覆写；省略时默认启用全部图层并复用实例主题色':
    'Layer baseline toggle and per-layer color overrides; omission enables all layers using the instance theme color',
  '可直接传给 guides 属性的布局辅助绘制函数': 'Layout guide drawing function ready to pass to the guides prop',
  '默认启用所有辅助层，颜色取当前容器的主题色': 'Draws all guide layers using the current container theme color',
  '辅助绘制投影，默认只覆盖当前实例；subtree 向后代布局提供同一画法':
    'Guide drawing function or configuration; subtree also applies it to descendant layouts',
  '由当前布局实例的最终局部几何生成辅助图元，不进入持久化 IR':
    'Projects the final container-local geometry into guides, outside persistent IR',
  归一化时保留的不透明声明数据: 'Opaque authoring data retained during normalization',
  '由 FlexLayout 静态读取的直属布局子项': 'Direct layout item read statically by FlexLayout',
  '由 GridLayout 静态读取的直属布局子项': 'Direct layout item read statically by GridLayout',
  '由 OverlayLayout 静态读取的直属布局子项': 'Direct layout item read statically by OverlayLayout',
  '容器与子项输入，保留传入对象引用': 'Container and item input; the input object reference is retained',
  '归一化时保留的不透明声明数据；省略时不附加声明':
    'Opaque data retained during normalization; omitted input adds no authoring data',
  '由布局适配器消费的 InputEmbed，不在创建时求解布局':
    'An InputEmbed consumed by the layout adapter; creation does not solve the layout',
  '直属布局 child 的作者侧输入': 'Authoring input for a direct layout child',
  '三种 Layout 容器的 InputEmbed adapter catalog': 'InputEmbed adapter catalog for the three layout containers',
  '容器与子项配置；静态默认值由 Schema 解析时应用':
    'Container and item configuration; Schema parsing applies static defaults',
  '带 layout 命名空间与容器类型的 Source IR，不修改 input':
    'Source IR with the layout namespace and container type; input is not mutated',
  持久化的单轴容器尺寸策略: 'Persistent sizing policy for one axis',
  持久化的双轴容器尺寸策略: 'Persistent two-axis sizing policy',
  '创建单轴尺寸策略时允许的 schema 输入': 'Schema input for an axis sizing policy',
  创建双轴尺寸策略时允许省略默认轴的输入: 'Two-axis sizing input allowing default axes to be omitted',
  物理轴上的项目对齐方式: 'Item alignment along a physical axis',
  单轴容器尺寸策略: 'Container sizing policy for one axis',
  剩余空间分布方式: 'Remaining-space distribution mode',
  布局项目所属的容器种类: 'Container kind owning a layout item',
  容器视觉溢出策略: 'Container visual overflow policy',
  'FlexLayout 主轴方向取值': 'FlexLayout main-axis direction values',
  '创建 FlexLayout 时允许省略固定 discriminator 与可选字段的输入':
    'FlexLayout input allowing fixed discriminators and optional fields to be omitted',
  '创建 FlexLayout item 时允许省略默认字段的输入': 'FlexLayout item input allowing defaulted fields to be omitted',
  'FlexLayout 换行策略取值': 'FlexLayout wrapping policy values',
  'FlexLayout 主轴剩余空间分布取值': 'FlexLayout main-axis remaining-space distribution values',
  '持久化的 Layout FlexLayout composite': 'Persistent FlexLayout composite input',
  '持久化的 FlexLayout item': 'Persistent FlexLayout item input',
  'FlexLayout 的主轴方向': 'FlexLayout main-axis direction',
  'FlexLayout 的换行策略': 'FlexLayout wrapping policy',
  'GridLayout 自动放置流向取值': 'GridLayout automatic placement direction values',
  'GridLayout fully explicit overlap 策略取值': 'GridLayout fully explicit overlap policy values',
  'Grid 单轴 placement 的 canonical JSON IR': 'Persistent JSON input for placement along one grid axis',
  'Grid track breadth 的 canonical JSON IR': 'Persistent JSON input for a grid track breadth',
  'Grid track 的 canonical JSON IR': 'Persistent JSON input for a grid track',
  'Grid 单轴 placement 的作者输入': 'Authoring input for placement along one grid axis',
  'Grid track breadth 的作者输入': 'Authoring input for a grid track breadth',
  'Grid track 的作者输入': 'Authoring input for a grid track',
  'GridLayout 的 resolved track artifact': 'Resolved GridLayout track artifact',
  'GridLayout 单轴最多解析的显式与隐式 track 数':
    'Maximum combined number of explicit and implicit tracks along one grid axis',
  'GridLayout 自动放置的流向': 'GridLayout automatic placement direction',
  'GridLayout 显式区域重叠策略': 'GridLayout explicit-area overlap policy',
  'Overlay 结构尺寸参与策略值': 'Overlay intrinsic-size participation policy values',
  'Overlay placement 的 canonical JSON IR': 'Persistent JSON input for Overlay placement',
  'Overlay placement 的作者输入': 'Authoring input for Overlay placement',
  'Overlay placement 判别值': 'Overlay placement discriminator values',
  'Overlay item 是否参与 container intrinsic size': 'Whether an Overlay item contributes to intrinsic container size',
  'Overlay item 的 placement 模式': 'Overlay item placement mode',
  'Layout Flex 布局的 React 声明组件': 'React declaration component for FlexLayout',
  'Flex 布局的 React 属性': 'React props for FlexLayout',
  '必须由 Flex 类型布局项目组成的子元素': 'Direct children must be flex layout items',
  'FlexLayout 直属 item 的 React authoring props': 'React authoring props for a direct FlexLayout item',
  '创建FlexLayout 嵌入项': 'Create a FlexLayout embed',
  'Vanilla FlexLayout authoring 输入': 'Vanilla authoring input for FlexLayout',
  'Vanilla FlexLayout item 输入': 'Vanilla input for a FlexLayout item',
  'Layout Flex 布局的 InputEmbed adapter': 'InputEmbed adapter for FlexLayout',
  '创建保留省略字段与简写的 FlexLayout 持久化输入':
    'Create persistent FlexLayout input preserving omitted fields and shorthand',
  'FlexLayout 的 JSON-safe compile artifact payload': 'JSON-safe compilation artifact payload for FlexLayout',
  'Layout FlexLayout 的官方 Core layout-aware composite definition':
    'Official layout-aware composite definition for FlexLayout',
  'FlexLayout 的 Core Composite dependency provider': 'Composite dependency provider for FlexLayout',
  'FlexLayout factory 接受的作者输入': 'Authoring input accepted by the FlexLayout factory',
  'FlexLayout item 的作者输入': 'Authoring input for a FlexLayout item',
  'FlexLayout 的 canonical JSON IR': 'Persistent JSON input for FlexLayout',
  'FlexLayout item 的 canonical JSON IR': 'Persistent JSON input for a FlexLayout item',
  'Layout Grid 布局的 React 声明组件': 'React declaration component for GridLayout',
  'Grid 布局的 React 属性': 'React props for GridLayout',
  '必须由 Grid 类型布局项目组成的子元素': 'Direct children must be grid layout items',
  'GridLayout 直属 item 的 React authoring props': 'React authoring props for a direct GridLayout item',
  '创建GridLayout 嵌入项': 'Create a GridLayout embed',
  'Vanilla GridLayout authoring 输入': 'Vanilla authoring input for GridLayout',
  'Vanilla GridLayout item 输入': 'Vanilla input for a GridLayout item',
  'Layout Grid 布局的 InputEmbed adapter': 'InputEmbed adapter for GridLayout',
  '创建保留省略字段与简写的 GridLayout 持久化输入':
    'Create persistent GridLayout input preserving omitted fields and shorthand',
  'GridLayout 的 JSON-safe compile artifact payload': 'JSON-safe compilation artifact payload for GridLayout',
  'Layout GridLayout 的官方 Core layout-aware composite definition':
    'Official layout-aware composite definition for GridLayout',
  'GridLayout 的 Core Composite dependency provider': 'Composite dependency provider for GridLayout',
  'GridLayout factory 接受的作者输入': 'Authoring input accepted by the GridLayout factory',
  'GridLayout item 的作者输入': 'Authoring input for a GridLayout item',
  'GridLayout 的 canonical JSON IR': 'Persistent JSON input for GridLayout',
  'GridLayout item 的 canonical JSON IR': 'Persistent JSON input for a GridLayout item',
  'Layout Overlay 布局的 React 声明组件': 'React declaration component for OverlayLayout',
  'Overlay 布局的 React 属性': 'React props for OverlayLayout',
  '必须由 Overlay 类型布局项目组成的子元素': 'Direct children must be overlay layout items',
  'OverlayLayout 直属 item 的 React authoring props': 'React authoring props for a direct OverlayLayout item',
  '创建OverlayLayout 嵌入项': 'Create a OverlayLayout embed',
  'Vanilla OverlayLayout authoring 输入': 'Vanilla authoring input for OverlayLayout',
  'Vanilla OverlayLayout item 输入': 'Vanilla input for a OverlayLayout item',
  'Layout Overlay 布局的 InputEmbed adapter': 'InputEmbed adapter for OverlayLayout',
  '创建保留省略字段与简写的 OverlayLayout 持久化输入':
    'Create persistent OverlayLayout input preserving omitted fields and shorthand',
  'OverlayLayout 的 JSON-safe compile artifact payload': 'JSON-safe compilation artifact payload for OverlayLayout',
  'Layout OverlayLayout 的官方 Core layout-aware composite definition':
    'Official layout-aware composite definition for OverlayLayout',
  'OverlayLayout 的 Core Composite dependency provider': 'Composite dependency provider for OverlayLayout',
  'OverlayLayout factory 接受的作者输入': 'Authoring input accepted by the OverlayLayout factory',
  'OverlayLayout item 的作者输入': 'Authoring input for a OverlayLayout item',
  'OverlayLayout 的 canonical JSON IR': 'Persistent JSON input for OverlayLayout',
  'OverlayLayout item 的 canonical JSON IR': 'Persistent JSON input for a OverlayLayout item',
  '提供恰好一个可绘制 JSX 子元素；不能同时传 ir': 'Provide exactly one drawable JSX child; cannot be combined with ir',
  'JSX 分支不接受 IR 输入': 'The JSX branch does not accept IR input',
  'IR 分支不接受 JSX 子元素': 'The IR branch does not accept JSX children',
  '已声明的可序列化子图形；不能同时传 children': 'A serializable child drawing; cannot be combined with children',
  选择匹配的直属布局容器: 'Select the matching direct layout container',
  '容器内稳定身份；省略时内部按位置生成，不读取 React key':
    'Stable identity within the container; omission generates a positional internal key, independently of React key',
  '必须由 Flex 类型布局项目组成的子元素；省略时容器为空':
    'Direct children must be flex layout items; omission creates an empty container',
  '必须由 Grid 类型布局项目组成的子元素；省略时容器为空':
    'Direct children must be grid layout items; omission creates an empty container',
  '必须由 Overlay 类型布局项目组成的子元素；省略时容器为空':
    'Direct children must be overlay layout items; omission creates an empty container',
  '作者声明的直属子项，省略时按空列表处理': 'Authored direct items; omission is treated as an empty list',
  同次编译已求解的布局产物: 'Solved layout artifact from the same compilation',
  '三种 Layout compile artifact payload 的判别联合':
    'Discriminated union of the three Layout compile artifact payloads',
  'Layout 包结构化错误码': 'Structured error codes for the Layout package',
  作者输入或嵌套结构不满足布局声明约束: 'Authored input or nesting structure violates layout declaration constraints',
  '尺寸、间距、权重或矩形等几何数值无效': 'Invalid geometric value such as size, spacing, weight, or rectangle',
  布局项放置越界或发生不允许的重叠冲突: 'Layout item placement is out of bounds or causes a disallowed overlap',
  编译管线内部不变量被破坏: 'Internal compilation pipeline invariant violated',
  布局求解器内部不变量被破坏: 'Internal layout solver invariant violated',
  'Layout 包结构化错误码取值': 'Structured error code values for the Layout package',
  'Layout 包错误的构造参数': 'Constructor options for Layout package errors',
  'Layout 包在 authoring、求解和 lowering 阶段报告的结构化错误':
    'Structured error reported by the Layout package during authoring, solving, and lowering',
  '创建 Layout 包结构化错误': 'Create a structured Layout package error',
  错误分类代码: 'Error classification code',
  面向调用方的错误消息: 'Caller-facing error message',
  与错误代码关联的结构化详情: 'Structured details associated with the error code',
  导致当前错误的原始异常或值: 'Original exception or value that caused this error',
};

/** 复用布局宿主词典，未收录说明仍阻止生成 */
export const translateLayoutComponentApiReference = (source: string): string => {
  if (!/[\u3400-\u9fff]/u.test(source)) return source;
  if (translations[source]) return translations[source];

  return translateLayoutApiReference(source);
};
