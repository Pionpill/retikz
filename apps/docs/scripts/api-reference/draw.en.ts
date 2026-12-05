/** 经核对的绘制 API 英文说明，源码标识符保持不变 */
const translations: Readonly<Partial<Record<string, string>>> = {
  '混合模式：解析后值；undefined / normal = 普通 source-over':
    'Resolved blend mode; omitted or normal uses source-over',
  '填充透明度 0~1': 'Fill opacity from 0 to 1',
  '填充规则：`nonzero`（默认）/ `evenodd`（环形 / 孔洞场景）': 'Fill rule: nonzero (default) or evenodd for holes',
  '投影：解析后对象（preset 已展开 + 显式覆盖合并）；undefined = 无投影':
    'Resolved shadow with preset and explicit overrides merged; omitted means no shadow',
  '描边透明度 0~1': 'Stroke opacity from 0 to 1',
  '附加的整条路径标签，不接受额外步骤': 'Additional whole-path labels; extra steps are not accepted',
  声明附着于整条路径的标签: 'Declares a label attached to the whole path',
  'Path 标签的内容和外观': 'Path label content and appearance',
  标签正文: 'Label content',
  路径段标签: 'Path segment label',
  '以 Step 子元素声明标签；显式 label 优先':
    'Declares a segment label as a Step child; an explicit label takes precedence',
  '以子文本声明路径段标签，并配置沿段位置、偏移和描边中断':
    'Text, placement and stroke interruption for a segment label',
  '标签文字内容；必须是字符串': 'Label text; must be a string',
  路径步骤属性: 'Path step props',
  '显式圆心目标，省略时沿用 Core 弧段的圆心推导语义': 'Explicit arc center; omit it to let Core infer the center',
  '仅决定指定轴分量的目标，可使用目标标识字符串简写':
    'Target for the selected axis only; accepts a target reference string',
  '弯曲路径的终点，可使用目标标识字符串简写': 'Bend endpoint; accepts a target reference string',
  '三次贝塞尔曲线终点，可使用目标标识字符串简写': 'Cubic Bézier endpoint; accepts a target reference string',
  '二次贝塞尔曲线终点，可使用目标标识字符串简写': 'Quadratic Bézier endpoint; accepts a target reference string',
  '直线终点，可使用目标标识字符串简写': 'Line endpoint; accepts a target reference string',
  '移动后的目标位置，可使用目标标识字符串简写': 'Move destination; accepts a target reference string',
  '矩形的一个对角点，可使用目标标识字符串简写': 'First rectangle corner; accepts a target reference string',
  '矩形的另一个对角点，可使用目标标识字符串简写': 'Opposite rectangle corner; accepts a target reference string',
  '自定义路径定义直接提供几何，不传步骤来源': 'The custom path definition supplies its geometry without a step source',
  '具名路径构造函数的配置，必须选择一种步骤来源': 'Path options specifying exactly one source of steps',
  '路径走向简写，与 JSX 子步骤二选一': 'Path shorthand, mutually exclusive with JSX step children',
  '按声明顺序收集的 Step 子元素': 'Step children collected in declaration order',
  路径定位比例的解释方式: 'Interpretation of a normalized path position',
  按有效绘制段分配参数区间: 'Allocate equal parameter intervals to drawable segments',
  按所选路径的累计长度定位: 'Locate by cumulative length of the selected path',
  路径定位使用的圆角前后几何: 'Path geometry before or after corner rounding',
  圆角前的原始步骤几何: 'Original step geometry before corner rounding',
  圆角处理后的路径几何: 'Path geometry after corner rounding',
  已确定的比例解释方式: 'Resolved position interpretation',
  继承合并后确定的定位几何: 'Position geometry resolved after inheritance',
  '按绘制段均分参数采样参考路径；圆角路径按最终几何弧长采样':
    'Sample the reference path with equally divided segment parameters; rounded paths use arc length along the final geometry',
  注册路径定义的解析与编译契约: 'Parsing and compilation contract for a registered path definition',
  '把该 path 编译成 Scene primitive；返回 null 表示该 path 不产生输出':
    'Compile the path into Scene primitives; return null when the path produces no output',
  '非空 path registry key': 'Non-empty path registry key',
  '该 path 的完整 source subject schema': 'Complete source subject schema for this path',
  '经 schema、继承及默认值解析后的配置，不保留 Source 简写':
    'Configuration resolved from the schema, inheritance, and defaults, without Source shorthands',
  '定义路径并保留 schema 与编译上下文的类型关联':
    'Define a path while preserving the type relationship between its schema and compilation context',
  '宿主是否允许自动断线；为 true 且标签居中时，缺省的 interrupt 取 true，显式值始终优先':
    'Whether the host allows automatic interruption; if true and the label is centered, interrupt defaults to true. An explicit value always takes precedence',
  '默认位置为 0.5，距离和断口每侧留白均为 4；未指定 side 时，随线倾斜的标签居中，其余位于上方':
    'Position defaults to 0.5; distance and the gap on each side default to 4. If side is omitted, sloped labels are centered and other labels are placed above the path',
  '将标签位置简写换算为比例，并补齐方向、距离和断线配置':
    'Convert label position shorthands to a fraction and complete side, distance, and interruption options',
  已补齐默认值的标签位置与断线配置: 'Label placement and path interruption options with defaults applied',
  局部基准正方形边长: 'Side length of the local reference square',
  实例未指定长度时使用的默认长度: 'Default length when the instance does not specify one',
  实例未指定宽度时使用的默认宽度: 'Default width when the instance does not specify one',
  是否通过描边表达空心轮廓: 'Whether a stroke represents the hollow outline',
  '外轮廓补偿量；省略时空心定义使用已解析线宽的一半，实心定义使用 0':
    'Outer outline compensation; defaults to half the resolved stroke width for hollow definitions and 0 for solid definitions',
  '尖端横坐标；省略时使用已解析的 baseSize，沿线放置时以尖端为锚点':
    'Tip x coordinate; defaults to the resolved baseSize, with the tip as the anchor for placement along a line',
  '局部放置锚点，省略时使用基准正方形中心': 'Local placement anchor; defaults to the center of the reference square',
  标记图元生成上下文: 'Context for generating mark primitives',
  自定义形状参数: 'Custom shape parameters',
  已解析的描边: 'Resolved stroke',
  已解析的填充: 'Resolved fill',
  局部轮廓线宽: 'Outline width in local coordinates',
  虚线节奏: 'Dash pattern',
  虚线偏移: 'Dash offset',
  描边端帽: 'Stroke line cap',
  描边连接: 'Stroke line join',
  坐标取整函数: 'Coordinate rounding function',
  可注册的标记形状定义: 'Registerable mark shape definition',
  注册名称: 'Registered name',
  '局部基准正方形边长，默认 10': 'Local base-square size; defaults to 10',
  '局部放置锚点，默认基准正方形中心': 'Local placement anchor; defaults to the base-square center',
  '是否通过描边表达空心轮廓，默认 false': 'Whether stroke draws a hollow outline; defaults to false',
  '默认长度参数，默认 8': 'Default length parameter; defaults to 8',
  '默认宽度参数，默认 8': 'Default width parameter; defaults to 8',
  根据已解析的样式和参数生成局部基础图元: 'Generate local primitives from resolved styles and parameters',
  声明标记形状定义: 'Declare a mark shape definition',
  增加端点接触与截断几何的箭头定义:
    'Arrow definition extending mark generation with endpoint contact and shortening geometry',
  '局部几何沿箭头轴向的包络后缘，必须不晚于线接触点':
    'Back edge along the arrow axis; must not exceed the line contact coordinate',
  '线接触点，决定路径截断与端点定位': 'Line contact coordinate for path shortening and endpoint placement',
  '外轮廓补偿量，默认空心定义为 strokeWidth / 2，实心定义为 0':
    'Outline inset; defaults to strokeWidth / 2 for hollow definitions and 0 for solid definitions',
  '尖端横坐标，默认 baseSize；沿线放置时以尖端为锚点':
    'Tip x-coordinate; defaults to baseSize and serves as the along-path anchor',
  声明端点箭头定义: 'Declare an endpoint arrow definition',
  '端点箭头配置，或用方向字符串快捷启用起点、终点或两端箭头':
    'Endpoint arrow configuration, or a direction shorthand enabling the start, end, or both arrows',
  '支持方向简写 ->、<-、<->，或用 start 与 end 分别配置端点箭头':
    'Supports ->, <-, and <-> direction shorthands, or start and end objects for individual endpoint configuration',
  起末端箭头配置: 'Endpoint arrow configuration',
  路径起点与终点的箭头配置: 'Arrow configuration at the path start and end',
  'start 与 end 分别启用端点箭头并处理路径截断':
    'start and end independently enable endpoint arrows and stroke shortening',
  '起末端箭头配置；start / end 分别声明外观与 endpointOverlap，并根据接触几何截断主线':
    'Endpoint arrows: start / end configure appearance and endpointOverlap, shortening the stroke according to contact geometry',
  '沿整条路径弧长放置内容；每项包含 pos、rotate、scale 和 mark，不改变宿主路径几何':
    'Content placed by whole-path arc length, with pos, rotate, scale, and mark; does not change host geometry',
  '起末端箭头配置，包含外观和端点重叠': 'Endpoint arrow appearance and overlap',
  沿路径按弧长比例放置图元标记: 'Place primitive marks by arc-length fraction along the path',
  '复用箭头外观或注册标记定义，任何位置均不截断路径':
    'Reuse arrow appearance or registered mark definitions without shortening the path at any position',
  '箭头注册名称，供端点箭头与箭头形标记的 shape 引用':
    'Registered arrow name referenced by shape on endpoint arrows and arrow-shaped marks',
  声明沿路径标记定义: 'Declare a mark definition for placement along paths',
  可注册的沿路径标记定义: 'A registrable definition for marks along paths',
  标记注册名称: 'Registered mark name',
  生成以原点为放置锚点的局部基础图元: 'Emit local primitives anchored at the origin',
  标记定义生成局部图元所需的宿主上下文: 'Host context for emitting mark-local primitives',
  宿主路径的有效描边: 'Effective host path stroke',
  编译坐标精度取整: 'Round coordinates to compile precision',
  'kind 决定可用字段；省略时首步为 move，后续为 line':
    'The kind determines the available fields; when omitted, the first step is a move and later steps are lines',
  '声明移动、连线或闭合等路径动作': 'Declares a path action such as moving, drawing a segment, or closing a subpath',
  '有效描边；实心定义默认无轮廓，空心定义缺少主色时继承宿主描边':
    'Effective stroke; filled definitions have no outline by default, while hollow definitions without a master color inherit the host stroke',
  '原定义对象，保留路径和产物类型，不复制或修改输入':
    'The original definition object, preserving path and output types without copying or modifying the input',
  '原定义对象，保留路径类型，不复制或修改输入':
    'The original definition object, preserving the path type without copying or modifying the input',
  '已解析的虚线节奏；省略时使用定义自身的默认': 'Resolved dash pattern; omission preserves the definition default',
  已解析的虚线偏移: 'Resolved dash offset',
  已解析的描边端帽: 'Resolved stroke cap',
  '已解析的描边连接；省略时使用定义自身的默认': 'Resolved stroke join; omission preserves the definition default',
  '所属者产物的 JSON 类型；默认 never 时不能声明 ownerOutput，否则必须声明发布产物':
    'JSON type of the owner output; the default never disallows ownerOutput, while other types require declaring the published output',
  'RetikzCoreError 当 name 为空或仅含空白字符、schema 没有 parse 函数时':
    'RetikzCoreError when name is empty or whitespace-only, or schema has no parse function',
  '通过编译上下文发布的 JSON 产物类型': 'JSON output type published through the compile context',
  '包含路径定义及 ownerOutput 发布标记的定义': 'A path definition including its ownerOutput publication flag',
  'marker 元素级不透明度 0..1，与路径整体不透明度相乘；省略时不额外降低不透明度':
    'Marker opacity from 0 to 1, multiplied by the overall path opacity; omission applies no additional reduction',
  '屏幕绝对出射角（度）；任一 outAngle / inAngle 触发切线模式，缺省出射角为 0，优先于对称配置':
    'Absolute screen outgoing angle in degrees; either outAngle or inAngle selects tangent mode, with outgoing angle defaulting to 0 and symmetric settings ignored',
  '屏幕绝对入射角（度）；任一 outAngle / inAngle 触发切线模式，缺省入射角为 180':
    'Absolute screen incoming angle in degrees; either outAngle or inAngle selects tangent mode, with incoming angle defaulting to 180',
  '切线模式的正数控制点距离倍率，默认 1；也缩放自环默认大小，对称模式忽略':
    'Positive control-point distance multiplier for tangent mode, default 1; also scales loops and is ignored in symmetric mode',

  采样结构化参考路径的位置与切线: 'Samples the position and tangent of a structured reference path',
  '每条绘制 command 视为一个普通 step；未圆角时按绘制段均分参数，圆角时复用 Core 最终路径采样。空路径返回 undefined':
    'Each drawing command is treated as one ordinary step. Unrounded paths divide the parameter equally across drawing segments; rounded paths reuse Core final-path sampling. Empty paths return undefined',
  '展开位置、方向、距离、interruption 与断口留白的默认值':
    'Resolves defaults for position, side, distance, interruption and gap',
  '标签的几何配置，不含文本和视觉外观': 'Label geometry excluding text and visual appearance',
  '已展开默认的标签几何，不含文本和视觉外观':
    'Label geometry with defaults resolved, excluding text and visual appearance',
  路径上的归一化位置: 'Normalized position along the path',
  相对宿主的方向: 'Side relative to the host',
  相对宿主的距离: 'Distance relative to the host',
  是否中断宿主描边: 'Whether to interrupt the host stroke',
  断口留白: 'Gap around the stroke interruption',

  '包装自定义几何的完整输出，汇总宿主标签边界并应用 Path rotate / scale 与元数据':
    'Wraps complete custom geometry output, includes host-label bounds, and applies Path rotate / scale and metadata',
  '在全部标签发射后调用一次并直接返回；emitStroke 的结果已包装，不应再次调用':
    'Call once after emitting all labels and return the result directly; emitStroke results are already wrapped and must not be wrapped again',

  '通过 Kernel 共享布局编译已定位的边界标签': 'Compiles positioned boundary labels through shared Kernel layout',
  由宿主几何确定边界基点的标签请求: 'Label request with its boundary anchor determined by host geometry',
  'Kernel 共享标签配置': 'Shared Kernel label configuration',
  宿主局部坐标中的边界支撑点: 'Boundary support point in host-local coordinates',
  单位外向向量: 'Outward unit vector',
  '相对宿主的字段路径，用于失败诊断': 'Field path relative to the host, used for failure diagnostics',

  '箭头名称、尺寸及几何生成函数组成的定义': 'Definition containing the arrow name, dimensions, and geometry emitter',
  '原定义对象，不复制或修改输入': 'The original definition object, without copying or modifying the input',
  '校验名称后的原定义对象，不复制或修改输入':
    'The original definition object after name validation, without copying or modifying the input',
  'RetikzCoreError 当 name 为空或仅含空白字符时': 'RetikzCoreError when name is empty or contains only whitespace',
  定义不发布所属者产物的路径定义: 'Define a path that does not publish owner output',
  '经定义 schema 解析后的路径类型，默认使用 IRPathBase':
    'Path type parsed by the definition schema; defaults to IRPathBase',
  '包含名称、完整路径 schema 和编译函数的定义':
    'Definition containing the name, complete path schema, and compile function',
  '校验后的原定义对象，保留路径类型，不复制或修改输入':
    'The original validated definition, preserving the path type without copying or modifying the input',
  定义发布所属者产物的路径定义: 'Define a path that publishes owner output',
  '经定义 schema 解析后的路径类型': 'Path type parsed by the definition schema',
  '由 ownerOutput.schema 校验、通过编译上下文发布的 JSON 产物类型':
    'Type of JSON output validated by ownerOutput.schema and published through the compile context',
  '包含路径定义及 ownerOutput.schema 的定义': 'Path definition including ownerOutput.schema',
  '校验后的原定义对象，保留路径和产物类型，不复制或修改输入':
    'The original validated definition, preserving path and output types without copying or modifying the input',
  '定义路径，保留路径及所属者产物的类型关联':
    'Define a path while preserving the relationship between path and owner output types',
  'RetikzCoreError 当 name 为空或仅含空白字符、schema 没有 parse 函数，或提供的 ownerOutput.schema 不是对象时':
    'RetikzCoreError when name is empty or whitespace-only, schema has no parse function, or the supplied ownerOutput.schema is not an object',
  '注册路径定义的解析、编译与可选所属者产物契约':
    'Contract for registering path parsing, compilation, and optional owner output',
  '完整路径 schema 的解析结果类型，同时决定编译上下文的 path 字段；默认使用 IRPathBase':
    'Result type of the complete path schema, also determining the compile context path field; defaults to IRPathBase',
  '所属者产物的 JSON 类型；默认 never 时不能声明 ownerOutput，否则必须提供对应的产物 schema':
    'JSON type of owner output; the default never disallows ownerOutput, otherwise a matching output schema is required',
  '经当前路径定义的 schema 解析后的路径类型，决定 path 字段的结构；默认使用 IRPathBase':
    'Path type parsed by the current path definition schema; determines the structure of the path field and defaults to IRPathBase',
  '通过 ownerOutput.publish 发布的 JSON 产物类型；默认 never 表示不发布所属者产物':
    'Type of the JSON output published through ownerOutput.publish; defaults to never, indicating that no owner output is published',
  '折角 step 鉴别字面量': 'Discriminant for a fold step',
  折角终点: 'Fold endpoint',
  两段折角走向: 'Two-segment fold direction',
  三段折角走向: 'Three-segment fold direction',
  中间腿的归一化位置: 'Normalized position of the middle leg',

  '路径配置，way 与 children 互斥': 'Path configuration; way and children are mutually exclusive',
  保留配置字段的路径作者输入: 'Path authoring input preserving the configuration fields',

  '椭圆的 x、y 轴半径': 'Ellipse radii on the x and y axes',
  '用子步骤声明路径，并设置样式、箭头与交互':
    'Declare a path with child steps and configure its style, arrows, and interactions',
  '路径定义，省略时使用内置 stroke；自定义种类通过 Layout.compile.paths 注册':
    'Path; defaults to built-in stroke. Register custom kinds through Layout.compile.paths',
  '所选路径定义的 JSON 参数；内置 stroke 不接受此字段':
    'JSON options for the selected path; built-in stroke does not accept this field',
  附着于整条路径的一个或多个几何标签: 'One or more geometry labels attached to the whole path',
  '创建作者侧路径输入，身份由配置中的 id 声明':
    'Create path authoring input, with identity declared by the configuration id',
  '路径步骤序列；与 way 互斥': 'Path steps; mutually exclusive with way',

  'Arc action：按起末角度绘制圆弧 / 椭圆弧段；圆心缺省取游标，可显式指定':
    'Arc action: draw a circular or elliptical arc between angles; the center defaults to the cursor and can be specified explicitly',
  '显式圆心；缺省取游标（上一 step anchor）': 'Explicit center; defaults to the cursor (the previous step anchor)',
  'sugar 形态': 'Sugar form',
  '终止角度（度），sweep 方向由 startAngle vs endAngle 决定':
    'End angle in degrees; sweep direction follows the relationship between startAngle and endAngle',
  '弧段 step 鉴别字面量': 'Discriminant for an arc step',
  边标注: 'Edge label',
  '弧半径；number 表示正圆，{ x, y } 表示椭圆': 'Arc radius: a number for a circle, or { x, y } for an ellipse',
  '起始角度（度，0° = +x、90° = +y screen-down；与 ArcStep / Node label 角度约定一致）':
    'Start angle in degrees: 0° is +x and 90° is screen-down +y, matching ArcStep and Node labels',
  'Axis-line action：把目标投影到当前 host 的一个局部轴并画单段直线':
    'Axis-line action: project a target onto one local axis of the current host and draw a straight segment',
  '保持的当前 host 局部轴': 'Local host axis whose current coordinate is preserved',
  '单轴连接 step 鉴别字面量': 'Discriminant for a single-axis step',
  '投影目标，仅支持笛卡尔坐标、NodeTarget 或对应字符串 shorthand':
    'Projection target: Cartesian coordinates, a NodeTarget, or the corresponding string shorthand',
  'Bend action：弧形简记，自动算控制点生成 cubic': 'Bend action: curve shorthand that computes cubic control points',
  '支持对称弯与非对称弯 / 自环两种模式；同给时 out/in 优先（编译层）。\n  三者全省时默认 left 对称弯。`from == to`（同节点 / 同坐标）配合 out/in 画自环':
    'Supports symmetric bends and asymmetric bends or loops. Explicit out/in angles take precedence during compilation. With all three omitted, defaults to a symmetric left bend. When `from == to`, explicit out/in angles create a loop',
  '对称弯模式的弯角度（度），缺省 30': 'Symmetric bend angle in degrees; defaults to 30',
  "对称弯模式的弯向：'left' / 'right'（视觉左右，相对 from→to）；可选，与 out/in 互补":
    "Symmetric bend direction: 'left' or 'right' relative to from→to; optional alongside the out/in form",
  '非对称弯 / 自环模式的入射角（度，TikZ `in=`）；与 outAngle 一起编译成 cubic':
    'Incoming angle in degrees for asymmetric bends or loops (TikZ `in=`); combined with outAngle into a cubic',
  '弧形简记 step 鉴别字面量': 'Discriminant for a bend step',
  '非对称弯 / 自环模式的曲线松紧系数（TikZ `looseness=`，控制控制点距离），缺省约 1；也缩放自环默认大小':
    'Control-point distance multiplier for asymmetric bends or loops (TikZ `looseness=`); defaults to approximately 1 and also scales the default loop size',
  '非对称弯 / 自环模式的出射角（度，TikZ `out=`）；与 inAngle 一起编译成 cubic，给定时优先于 bendDirection':
    'Outgoing angle in degrees for asymmetric bends or loops (TikZ `out=`); combined with inAngle into a cubic and takes precedence over bendDirection',
  终点: 'Endpoint',
  'CirclePath action：以游标为圆心绘制圆；无角度=整圆（画完回圆心），带角度=部分圆':
    'CirclePath action: draw around the cursor; without angles, draw a full circle and return to its center; with angles, draw a partial circle',
  '闭合模式：无角度=closed（整圆）；带角度=chord（弦，默认）/ sector（连回中心）/ open（纯弧）':
    'Closure: without angles, closed; with angles, chord (default), sector (back to center), or open (arc only)',
  '部分圆终止角（度）': 'Partial-circle end angle in degrees',
  '整圆 step 鉴别字面量': 'Discriminant for a circle-path step',
  '圆半径（user units）': 'Circle radius in user units',
  '部分圆起始角（度）；与 endAngle 同给才生效':
    'Partial-circle start angle in degrees; applies only together with endAngle',
  'Cubic action：三次贝塞尔，两个控制点': 'Cubic action: cubic Bézier with two control points',
  '第一控制点（影响起点切线）': 'First control point, affecting the start tangent',
  '第二控制点（影响终点切线）': 'Second control point, affecting the end tangent',
  '三次贝塞尔 step 鉴别字面量': 'Discriminant for a cubic Bézier step',
  曲线终点: 'Curve endpoint',
  'Curve action：二次贝塞尔，一个控制点': 'Curve action: quadratic Bézier with one control point',
  '控制点（仅支持笛卡尔 `[x, y]`）': 'Control point; only Cartesian `[x, y]` is supported',
  '二次贝塞尔 step 鉴别字面量': 'Discriminant for a quadratic Bézier step',
  'Cycle action：把当前子路径闭合回最近一次 move 起点':
    'Cycle action: close the current subpath to the most recent move point',
  '闭合 step 鉴别字面量；无 `to` / `label` / `children`——不可挂边标注、不消耗目标点':
    'Closure discriminant; accepts no `to`, `label`, or `children`, attaches no edge label, and consumes no target',
  'Draw 的作者侧属性': 'Authoring props for Draw',
  路径级箭头方向: 'Path-level arrow direction',
  箭头详细配置: 'Detailed arrow configuration',
  箭头端点放置配置: 'Endpoint arrow placement',
  折线拐角几何圆角半径: 'Geometric rounding radius at polyline corners',
  '实例视觉覆盖，逐字段覆盖继承默认值': 'Instance visual overrides, replacing inherited defaults field by field',
  'TikZ 风格的路径走向简写': 'TikZ-style route shorthand',
  路径走向简写: 'Route shorthand',
  '同层 stack 顺序': 'Stack order among siblings',
  'EllipsePath action：以游标为圆心绘制椭圆；无角度=整椭圆（画完回圆心），带角度=部分椭圆':
    'EllipsePath action: draw around the cursor; without angles, draw a full ellipse and return to its center; with angles, draw a partial ellipse',
  '闭合模式：无角度=closed（整椭圆）；带角度=chord（默认）/ sector（连回中心）/ open':
    'Closure: without angles, closed; with angles, chord (default), sector (back to center), or open',
  '部分椭圆终止角（度）': 'Partial-ellipse end angle in degrees',
  '整椭圆 step 鉴别字面量': 'Discriminant for an ellipse-path step',
  '椭圆 x 轴半径': 'Ellipse radius along the x axis',
  '部分椭圆起始角（度）；与 endAngle 同给才生效':
    'Partial-ellipse start angle in degrees; applies only together with endAngle',
  'Fold action：两段或三段正交折线': 'Fold action: a two- or three-segment orthogonal polyline',
  '`-|` / `|-` 使用一个转折点；`-|-` / `|-|` 使用两个转折点，并可用归一化 `fraction` 调整中间腿位置':
    '`-|` and `|-` use one turn; `-|-` and `|-|` use two turns, with normalized `fraction` controlling the middle leg',
  'Line action：从当前游标到目标点画直线': 'Line action: draw from the cursor to a target',
  'sugar 形态：`<Step><StepLabel>...</StepLabel></Step>`；其它 children 静默忽略':
    'Sugar form: `<Step><StepLabel>...</StepLabel></Step>`; other children are silently ignored',
  '省略时，首个步骤为 move，后续步骤为 line': 'When omitted, the first step is a move and subsequent steps are lines',
  '边标注，等价于 sugar `<StepLabel>` child': 'Edge label, equivalent to a sugar `<StepLabel>` child',
  直线终点: 'Line endpoint',
  'Move action：移动游标但不绘制': 'Move action: move the cursor without drawing',
  '移动 step 鉴别字面量': 'Discriminant for a move step',
  移动目标点: 'Move target',
  '路径级时间轴动画；渲染端播放或降级为静态，不参与布局':
    'Path-level timeline animation; rendered as animation or a static fallback, without participating in layout',
  "`'->'` 终点 / `'<-'` 起点 / `'<->'` 两端；省略或 `'none'` 无箭头":
    "`'->'` at the end, `'<-'` at the start, or `'<->'` at both ends; omitted or `'none'` means no arrows",
  '顶层默认 + 可选 `start` / `end` 子对象逐字段 merge override。空心 shape\n（open / openStealth / openDiamond / openCircle）上 `fill` silent no-op':
    'Top-level defaults with optional `start` and `end` overrides merged field by field. On hollow shapes (open, openStealth, openDiamond, and openCircle), `fill` is a silent no-op',
  '`overlap` 为实际端点共享值，`start` / `end` 可逐端覆盖；比例从默认位置插值到最终视觉后缘与逻辑端点对齐的位置':
    'Shared `overlap` for actual endpoints, with per-end `start` and `end` overrides; interpolates from default placement to alignment of the final visual back edge with the logical endpoint',
  '收集 JSX 时保留的作者元数据，不进入 Core IR':
    'Authoring metadata retained when collecting JSX; excluded from Core IR',
  '应当全部是 `<Step />`': 'All children should be `<Step />`',
  '路径 id；其他 path / position 通过这个 id 引用本路径，也作为水合挂点供事件 handler 绑定':
    'Path id, used by other paths or positions to reference it and by hydration to bind event handlers',
  '沿路径在归一化位置放标记（首批仅箭头）': 'Place marks at normalized positions along the path; currently only arrows',
  '用户自定义元数据；可在事件 / 水合上下文中读取，不参与布局。须为 JSON 可序列化对象':
    'JSON-serializable user metadata available in event and hydration contexts; does not participate in layout',
  '单击该图元（对应 DOM `click`）': 'Click on this element (DOM `click`)',
  '双击该图元（对应 DOM `dblclick`）': 'Double-click on this element (DOM `dblclick`)',
  '指针在该图元上按下（对应 DOM `pointerdown`）': 'Pointer pressed on this element (DOM `pointerdown`)',
  '指针进入该图元（由 `pointermove` 与命中 `id` 状态机合成，跨子元素不重复触发）':
    'Pointer enters this element, synthesized from `pointermove` and hit-ID state; moving between children does not trigger it again',
  '指针离开该图元（由 `pointermove` 与命中 `id` 状态机合成）':
    'Pointer leaves this element, synthesized from `pointermove` and hit-ID state',
  '指针在该图元上移动（对应 DOM `pointermove`）': 'Pointer moves over this element (DOM `pointermove`)',
  '指针在该图元上抬起（对应 DOM `pointerup`）': 'Pointer released on this element (DOM `pointerup`)',
  '右键该图元（对应 DOM `contextmenu`）；默认不阻止浏览器菜单，如需禁用请在回调内调用 `event.preventDefault()`':
    'Context menu on this element (DOM `contextmenu`); the browser menu is not suppressed by default, so call `event.preventDefault()` in the handler when needed',
  '在该图元上滚动滚轮（对应 DOM `wheel`）': 'Wheel input over this element (DOM `wheel`)',
  '整条 path 旋转（度，绕包围盒中心，正向 = 屏幕 y-down 视觉顺时针）':
    'Rotate the whole path in degrees about its bounding-box center; positive angles are visually clockwise in screen-down coordinates',
  '等价把 path 包一层绕其包围盒中心旋转的 Scope；端点先在当前 scope resolve 再整体旋转':
    'Equivalent to a Scope rotating the path around its bounding-box center; endpoints resolve in the current scope before rotation',
  '折线拐角几何圆角半径（TikZ `rounded corners=`）':
    'Geometric rounding radius at polyline corners (TikZ `rounded corners=`)',
  '对每个 line↔line 接缝插切圆弧、改路径几何（区别于 lineJoin 仅描边）；curve / arc / bezier / fold 接缝保持尖；按相邻段长 clamp；省略 = 尖角':
    'Insert a tangent arc at each line-to-line joint, changing geometry rather than only stroke appearance. Curve, arc, Bézier, and fold joints stay sharp; the radius is clamped to adjacent segment lengths. Omission keeps sharp corners',
  '整条 path 缩放（绕包围盒中心）：number 等比，或 `{ x, y }` 非等比':
    'Scale the whole path around its bounding-box center: a number for uniform scaling or `{ x, y }` for independent axes',
  'TikZ 风格路径走向简写，由 Vanilla 统一解析为步骤': 'TikZ-style route shorthand, parsed into steps by Vanilla',
  '显式栈序：大者在上；缺省 0 = 声明顺序；同值稳定保序；只在同层子节点间生效':
    'Explicit stack order: larger values are above; defaults to 0, equal values preserve declaration order, and comparison is limited to siblings',
  'Rectangle action：两对角定义的轴对齐矩形（可圆角）；编译为 path 命令':
    'Rectangle action: an axis-aligned rectangle from opposite corners, optionally rounded, compiled to path commands',
  '四角同圆角半径；缺省直角，compile clamp 到边长一半':
    'Shared corner radius; omitted means sharp corners, and compilation clamps it to half the side length',
  一角: 'One corner',
  '矩形 step 鉴别字面量': 'Discriminant for a rectangle step',
  '对角（顺序无关）': 'Opposite corner; order is irrelevant',
  'Smooth action：过当前游标 + `points` 的平滑曲线': 'Smooth action: a smooth curve through the cursor and `points`',
  '游标为隐式首 knot，曲线依次穿过 `points` 每个点；编译期经 centripetal Catmull-Rom 转成 cubic 链。\n  需前置 step 设游标；游标终于 `points` 末项。`tension` 缺省 1（标准 centripetal CR），<1 更紧、>1 更鼓':
    'The cursor is the implicit first knot; the curve passes through each entry in `points`, using centripetal Catmull–Rom converted to cubics. A preceding step must set the cursor, which ends at the last point. `tension` defaults to 1; values below 1 tighten the curve and values above 1 increase the bulge',
  '平滑曲线 step 鉴别字面量': 'Discriminant for a smooth step',
  '边标注，沿生成 cubic 按贝塞尔参数定位': 'Edge label positioned by Bézier parameter along the generated cubics',
  '游标之后依次穿过的点（顺序敏感）；单点 = 一段曲线，游标终于末点':
    'Ordered points after the cursor; one point creates one segment, and the cursor ends at the last point',
  '切线长度乘子（TikZ `tension`）；缺省 1，<1 更紧、>1 更鼓':
    'Tangent-length multiplier (TikZ `tension`); defaults to 1, with lower values tighter and higher values more rounded',
  路径简写: 'Path shorthand',
  '用 way 声明整条路径': 'Declares a complete path using way',
  绘图路径: 'Drawing path',
  '通过子步骤描述路径，也可由自定义路径定义提供几何':
    'Describes a path with child steps, or uses geometry supplied by a custom path definition',
  路径步骤: 'Path step',
  作者侧路径输入: 'Authoring input for a path',
  箭头的顶层默认与端点覆盖配置: 'Top-level arrow defaults and endpoint overrides',
  箭头端点的共享与逐端放置配置: 'Shared and per-end arrow placement settings',
  '归一化时保留的作者元数据，不进入 Core IR': 'Authoring metadata retained during normalization; excluded from Core IR',
  作者侧路径步骤: 'Authoring path step',
  '创建作者侧路径输入，支持 id 简写与完整配置':
    'Create authoring path input with an id shorthand or full configuration',
  '可注册的 arrow 定义': 'Registerable arrow definition',
  '描述箭头 marker 的尺寸、接触点和几何生成能力；定义本身不进入 IR':
    'Describes marker dimensions, contact points, and geometry generation; the definition itself is not IR',
  'marker 基础几何沿箭头轴向承诺的包络后缘，必须不晚于线接触点':
    'Promised back edge of the base marker geometry along its axis; must not lie beyond the line contact point',
  'marker 局部基准边长（viewBox `0 0 baseSize baseSize`，refY = baseSize/2）；缺省 10':
    'Marker-local base size (viewBox `0 0 baseSize baseSize`, refY = baseSize/2); defaults to 10',
  '默认箭头长度（length fallback）；缺省 8': 'Fallback arrow length; defaults to 8',
  '默认箭头宽度（width fallback）；缺省 8': 'Fallback arrow width; defaults to 8',
  '根据已解析样式，生成箭头局部坐标中的基础场景图元':
    'Generates basic Scene primitives in arrow-local coordinates from resolved styles',
  '编译时调用，由定义将上下文样式应用到生成的图元。外层负责箭头的缩放、旋转和定位，渲染后端负责实际绘制':
    'Called during compilation; the definition applies context styles to the generated primitives. The surrounding pipeline handles arrow scaling, rotation, and placement, while the rendering backend performs the actual drawing',
  '已解析的填充、描边样式及精度取整函数': 'Resolved fill and stroke styles and the precision rounding function',
  '组成箭头外观的基础场景图元序列，使用本定义的 baseSize 局部坐标系':
    'A sequence of basic Scene primitives forming the arrow, using this definition’s baseSize local coordinate system',
  '空心标志：true 时由描边表达外轮廓，并按 strokeWidth 修正接触点':
    'Hollow flag: when true, stroke defines the outline and strokeWidth adjusts the contact point',
  '线接触点静态 base，决定 path shrink 与 marker refX':
    'Base line contact point, used for path shortening and marker refX',
  'arrow 名称，由 IR `marks[].mark.shape` 引用；作者侧使用 `arrowDetail.shape`':
    'Arrow name referenced by IR `marks[].mark.shape`; authoring input uses `arrowDetail.shape`',
  '外轮廓补偿量（marker 局部坐标）；缺省时空心箭头用 strokeWidth/2，实心箭头用 0':
    'Outer-outline compensation in marker-local coordinates; defaults to strokeWidth/2 for hollow arrows and 0 for solid arrows',
  '尖端 x（shrink 用）；缺省 = baseSize': 'Tip x coordinate used for shortening; defaults to baseSize',
  'arrow emit 的运行时上下文': 'Runtime context for arrow emission',
  '提供已解析的颜色、描边粗细和取整函数，供定义生成 marker 几何':
    'Resolved colors, stroke width, and rounding function used to generate marker geometry',
  '填充颜色（实心箭头主导色；空心箭头会按 `hollow` 处理后传入）':
    'Fill color, the main color for solid arrows; processed according to `hollow` for hollow arrows',
  '描边粗细（marker 局部坐标，user units）；空心箭头据此画外轮廓':
    'Stroke width in marker-local user units, used to draw hollow outlines',
  '精度取整函数（与 compile/render 同一 round，保几何一致）':
    'Precision rounding shared with compile and render to keep geometry consistent',
  "描边颜色（无 override 时 = `{ kind: 'contextStroke' }`，继承 path stroke）":
    "Stroke color; without an override, `{ kind: 'contextStroke' }` inherits the path stroke",
  '描述 JSON 参数、可解析 target 参数和命令生成能力；定义本身不进入 IR':
    'Describes JSON parameters, resolvable target parameters, and command generation; the definition itself is not IR',
  '根据上下文生成低层 path 命令': 'Generate low-level path commands from the context',
  '返回命令使用与上下文一致的局部坐标；可返回 `move` 形成 sub-path':
    'Commands use the same local coordinates as the context and may contain `move` to start a subpath',
  '实例参数 schema': 'Instance parameter schema',
  '解析结果必须是 JSON object': 'Parsed output must be a JSON object',
  '需要解析为当前 Path 局部坐标的 params 顶层 key':
    "Top-level parameter keys to resolve into the current Path's local coordinates",
  '坐标均位于当前 Path 的局部坐标系，返回的命令由所属 GroupPrimitive 统一应用 scope transform':
    'All coordinates are local to the current Path; the owning GroupPrimitive applies the Scope transform to the returned commands',
  '当前游标局部坐标（上一段终点 / sub-path 起点）':
    'Current local cursor position: the preceding segment endpoint or subpath start',
  'paramsSchema 校验后的参数对象': 'Parameter object validated by paramsSchema',
  'targetParams 顶层 key 到当前 Path 局部坐标的解析结果':
    "Resolution of top-level targetParams keys into the current Path's local coordinates",
  '精度取整函数，与 compile/render 使用同一 round': 'Precision rounding shared with compile and render',
  'step.to resolve 后的局部坐标\n缺省表示 step 未给 `to`':
    'Local coordinates after resolving step.to; absent when the step omits `to`',
  '使用当前 `path`': 'Use the current `path`',
  'path 编译上下文': 'Path compilation context',
  '自定义路径可以完全接管输出，也可以调用回调复用标准描边逻辑':
    'A custom kind can take over output completely or reuse standard stroke logic through callbacks',
  '已解析的 renderer-neutral 宿主外观': 'Resolved renderer-neutral host appearance',
  '编译共享宿主标签，并支持路径定义提供侧向距离':
    'Compile shared host labels with optional side offsets supplied by the kind',
  '合并宿主标签默认配置，供路径定义在采样前确定标签位置':
    'Merge host label defaults before the path samples label positions',
  '复用 core 标准描边编译逻辑；不传 path 时使用当前 `path`':
    "Reuse Core's standard stroke compiler; omission uses the current `path`",
  '物化选定 steps，不应用 marker、dash、fill 或 custom path geometry':
    'Materialize selected steps without applying markers, dashes, fill, or custom path geometry',
  '当前 Path 的最终所属者产物 publisher': 'Publisher for the final output owned by the current Path',
  '经该 definition 完整 schema 解析后的 path subject': "Path subject parsed through this definition's complete schema",
  '与本次 compile 一致的取整函数': 'Rounding function shared with the current compilation',
  'path 编译结果': 'Path compilation result',
  'path definition 把高层 path 形态编译成当前 Path 局部坐标系中的 Scene primitive，\n  并返回同一坐标系内参与 bbox / transform 计算的关键点集合':
    "A path definition compiles a high-level path into Scene primitives in the current Path's local coordinates and returns points in that same space for bounds and transform calculations",
  '当前 Path 局部坐标系中的 layout 与路径级 rotate / scale 几何依据':
    "Geometry used for layout and path-level rotate/scale in the current Path's local coordinates",
  '当前 Path 局部坐标系中的实际渲染输出': "Actual rendering output in the current Path's local coordinates",
  'way DSL 数组：sugar `<Draw way={...}>` 输入形态': 'Way DSL array accepted by sugar `<Draw way={...}>`',
  'Sugar 层 way 数组 DSL 元素': 'An element of the sugar way-array DSL',
  '节点 id 字符串/笛卡尔/极坐标 → line（首项 move）；`{position,type}` 相对偏移对象 → IR relative/relativeAccumulate；horizontalTo/verticalTo → axis-line；四种裸 via 或 `{via,fraction}` 与下一项合并 fold；DrawWay.Cycle → cycle；curve/cubic/bend infix 与下一项合并；arc/circle/ellipse infix 以上一项为圆心不消耗下一项。Cycle/Relative/Accumulate 底层字符串刻意写丑避节点 id 撞结构':
    'Node-id strings, Cartesian points, and polar points become line steps (the first becomes move). Relative objects become IR relative/relativeAccumulate targets. horizontalTo/verticalTo become axis-line. A bare via or `{via,fraction}` combines with the next target into a fold. DrawWay.Cycle closes the subpath. curve/cubic/bend consume the next target, while arc/circle/ellipse use the previous position as center without consuming the next item. Internal Cycle/Relative/Accumulate strings avoid collisions with node ids',
  'Sugar 层 way 数组的关键字常量': 'Keyword constants for the sugar way-array DSL',
  'Cycle 闭合到 way 起点（底层字符串故意写丑避节点 id 冲突，只通过 DrawWay.Cycle 引用）；Hv/Vh/Hvh/Vhv 是两段或三段折角算子；Relative/Accumulate 相对偏移 way item 的 type 鉴别值（Relative=TikZ `(+x,+y)` 不推进 prevEnd，Accumulate=TikZ `(++x,++y)` 累积更新）。用 const + as const 而非 TS enum 避免 reverse-mapping 与字面量不互通':
    'Cycle closes to the way start and must be referenced through DrawWay.Cycle. Hv/Vh/Hvh/Vhv describe two- or three-segment folds. Relative/Accumulate discriminate relative-offset items: Relative preserves prevEnd, while Accumulate updates it cumulatively. A const object with as const avoids TypeScript enum reverse mappings and literal incompatibility',
  '定义 arrow 注册项': 'Define an arrow registry entry',
  '当前是 typed identity；保留入口用于对齐 registry API，并为未来校验或归一化预留空间':
    'Currently a typed identity, retained to align registry APIs and allow future validation or normalization',
  '当 name 为空时': 'When name is empty',
  '`<Arc>` 形态：圆弧（radius number）/ 椭圆弧（radius {x,y}）；必给角度（startAngle / endAngle / sweepAngle 三选二）':
    '`<Arc>` inputs: circular arc (numeric radius) or elliptical arc (radius {x,y}); exactly two of startAngle, endAngle and sweepAngle are required',
  '默认开放弧；给 `close="chord"`（弦闭合）或 `close="sector"`（连回圆心成扇形）可闭合成可填充区域。\n  `label` 透传到底层弧 step，文字沿弧定位（`position` 缺省 midway，按 startAngle..endAngle 线性映射）':
    'Open by default; `close="chord"` joins the endpoints, while `close="sector"` joins them to the center to form a fillable region. `label` is forwarded to the arc step, placing text along the arc (`position` defaults to midway and maps linearly across startAngle..endAngle).',
  "闭合方式：缺省 / `'open'` 开放弧；`'chord'` 两端点连弦闭合；`'sector'` 连回圆心成扇形（均可填充）":
    "Closure: omitted or `'open'` leaves an open arc; `'chord'` joins endpoints; `'sector'` joins them through the center. Closed regions can be filled.",
  '弧上边标注（透传到底层 step；`position` 缺省 midway，沿弧 startAngle..endAngle 线性映射）':
    'Arc label forwarded to the underlying step; `position` defaults to midway and maps linearly across startAngle..endAngle',
  '`<Rectangle>` 形态：四选一定两对角': '`<Rectangle>` inputs: one of four forms determines two opposite corners',
  '`<Polygon>` 形态：中心 + 外接圆半径（或边长）+ 边数':
    '`<Polygon>` inputs: center, circumradius (or side length), and side count',
  '`<Sector>` 形态：扇形（wedge 经圆心闭合）；圆 / 椭圆；必给角度（三选二）':
    '`<Sector>` inputs: a circular or elliptical wedge closed through its center; exactly two angle inputs are required',
  '实心扇形走 circlePath / ellipsePath 的 `closed="sector"`，圆心 = 游标，故 `center` 可为\n  节点 id / 极坐标等任意 Target。给 innerRadius（圆）或 innerRadiusX + innerRadiusY（椭圆）画**空心扇形**\n  （环形扇区 / donut 切片）；空心需算内 / 外弧端点，`center` 须 literal 笛卡尔。\n  `label` 透传到弧 step，沿弧定位（`position` 缺省 midway）':
    'Solid sectors use circlePath / ellipsePath with `closed="sector"`; the center is the cursor, so `center` accepts any Target, including node IDs and polar coordinates. Supply an inner radius to draw a hollow sector (annular sector / donut slice). Hollow sectors calculate inner and outer arc endpoints and require a literal Cartesian center. `label` is forwarded to the arc step and defaults to midway.',
  '`<Star>` 形态：中心 + 外/内半径（或外半径 + 内半径比例）+ 角数':
    '`<Star>` inputs: center, outer/inner radii (or outer radius and inner ratio), and point count',
  'Arc sugar——弧线（默认开放，可弦闭合 / 扇形闭合）':
    'Arc sugar: an open arc by default, optionally closed by a chord or through the center',
  'center 透传（任意 Target，可为节点 id / 极坐标）。\n  开放弧展开为 `<Path><Step move(center)><Step arc(center)></Path>`（pen 停在弧端点，输出与旧版一致）；\n  `close="chord"|"sector"` 改走 circlePath / ellipsePath 的对应 closed 模式（圆心 = 游标）':
    'Forwards center as any Target, including node IDs and polar coordinates. An open arc expands to `<Path><Step move(center)><Step arc(center)></Path>` and leaves the cursor at the arc endpoint. `close="chord"|"sector"` uses the matching closed mode of circlePath / ellipsePath, with the center as the cursor.',
  'Circle sugar——展开为 Path + circlePath step': 'Circle sugar: expands to Path and a circlePath step',
  'Ellipse sugar——展开为 Path + ellipsePath step': 'Ellipse sugar: expands to Path and an ellipsePath step',
  'Rectangle sugar——展开为 `<Path><Step move(from)><Step rectangle(from,to)></Path>`':
    'Rectangle sugar: expands to `<Path><Step move(from)><Step rectangle(from,to)></Path>`',
  '`{ corner1, corner2 }` 透传（任意 Target，直接作 rectangle 的 from/to）；其余形态需算坐标 → 限 literal 笛卡尔':
    '`{ corner1, corner2 }` forwards any Target directly as rectangle from/to; other forms compute coordinates and require literal Cartesian inputs',
  'Polygon sugar——正多边形，展开为 `<Path>` 的 `move + (sides-1) line + cycle`':
    'Polygon sugar: a regular polygon expanded to `<Path>` with `move + (sides-1) line + cycle`',
  '纯几何 sugar，无 IR 改动。center 须 literal 笛卡尔（组件内算顶点）。`sides >= 3`。\n  边长形态由 `R = sideLength / (2·sin(π/sides))` 反算外接半径':
    'Pure geometric sugar with no IR changes. Center must be literal Cartesian coordinates because vertices are computed in the component. `sides >= 3`. The side-length form derives circumradius as `R = sideLength / (2·sin(π/sides))`.',
  'Sector sugar——扇形': 'Sector sugar: a sector',
  '实心（无内半径）：`move(center) → circlePath/ellipsePath(closed="sector")`——圆心 = 游标，\n  center 接任意 Target。空心（给内半径）：`move(外弧起点) → 外弧 → line(内弧终点) → 内弧(反向) → line(回外弧起点)`——\n  末段用 line 回起点而非 cycle（内弧不在 hasTo 内，cycle 会从前一段闭合而错位），需 literal center 算端点':
    'Solid sectors (without an inner radius): `move(center) → circlePath/ellipsePath(closed="sector")`, with center as cursor and any Target accepted. Hollow sectors: move to the outer arc start, draw the outer arc, line to the inner arc end, draw the reversed inner arc, and line back to the outer start. The last segment uses line rather than cycle to avoid closing from the wrong previous segment; endpoint calculations require a literal center.',
  'Star sugar——星形，展开为 `<Path>` 的 `move + (2·points-1) line + cycle`（交替外/内半径顶点）':
    'Star sugar: expands to `<Path>` with `move + (2·points-1) line + cycle`, alternating outer and inner vertices',
  '纯几何 sugar，无 IR 改动。center 须 literal 笛卡尔。`points >= 2`。\n  缺省 innerRadius = outerRadius × 0.5':
    'Pure geometric sugar with no IR changes. Center must be literal Cartesian coordinates. `points >= 2`. By default, innerRadius = outerRadius × 0.5.',
  '圆弧步骤属性：按起止角度绘制圆弧或椭圆弧段；圆心缺省时取当前位置，也可显式指定':
    'Arc step properties: draws a circular or elliptical arc segment between start and end angles; defaults to the current cursor as center or accepts an explicit center',
  '通过 `<StepLabel>` 子元素声明步骤标注': 'Declare step labels through `<StepLabel>` children',
  '单轴直线步骤属性：将目标投影到当前局部坐标系的水平或垂直轴并绘制单段直线':
    'Axis-line step properties: projects the target onto the horizontal or vertical axis of the current local coordinate system and draws a single straight segment',
  '弯曲步骤属性：按方向与角度自动计算三次贝塞尔控制点':
    'Bend step properties: automatically computes cubic Bézier control points from bend direction and angles',
  "支持对称弯与非对称弯/自环两种模式；提供 `outAngle` 或 `inAngle` 时按出射/入射角优先计算，两者均省略时进入对称模式（`bendDirection` 默认 `'left'`、`bendAngle` 默认 `30`）；起点与终点重合时配合 `outAngle` / `inAngle` 可绘制自环":
    "Supports symmetric bends and asymmetric bends or self-loops. Supplying `outAngle` or `inAngle` computes control points from exit/entry angles; omitting both enters symmetric mode (`bendDirection` defaults to `'left'`, `bendAngle` defaults to `30`). Coincident endpoints with `outAngle` / `inAngle` draw a self-loop",
  '整圆/圆弧路径步骤属性：以当前位置为圆心绘制圆；省略起止角度时绘制闭合整圆并停留在圆心，指定角度时绘制部分圆弧':
    'Circle path step properties: draws a circle centered at the current cursor; omitting start and end angles draws a closed full circle and stays at the center, while specifying angles draws a partial arc',
  '三次贝塞尔步骤属性：使用两个控制点绘制三次贝塞尔曲线':
    'Cubic Bézier step properties: draws a cubic Bézier curve using two control points',
  '二次贝塞尔步骤属性：使用单个控制点绘制二次贝塞尔曲线':
    'Quadratic Bézier step properties: draws a quadratic Bézier curve using a single control point',
  '闭合步骤属性：将当前子路径闭合回最近一次移动起点':
    'Cycle step properties: closes the current subpath back to the most recent move start point',
  '椭圆路径步骤属性：以当前位置为中心绘制椭圆；省略起止角度时绘制闭合整椭圆并停留在中心，指定角度时绘制部分椭圆弧':
    'Ellipse path step properties: draws an ellipse centered at the current cursor; omitting start and end angles draws a closed full ellipse and stays at the center, while specifying angles draws a partial elliptical arc',
  '折线步骤属性：两段或三段正交折线': 'Fold step properties: two- or three-segment orthogonal polyline',
  '`-|` / `|-` 使用一个转折点；`-|-` / `|-|` 使用两个转折点，并可用归一化 `fraction` 调整中间段位置':
    '`-|` / `|-` uses one corner; `-|-` / `|-|` uses two corners with a normalized `fraction` controlling the middle segment position',
  '直线步骤属性：从当前位置到目标点绘制直线':
    'Line step properties: draws a straight line from the current cursor to the target',
  '移动步骤属性：移动当前位置但不绘制路径': 'Move step properties: moves the current cursor without drawing',
  '矩形路径步骤属性：由两个对角点定义的轴对齐矩形（支持圆角），编译为路径命令':
    'Rectangle step properties: an axis-aligned rectangle defined by two opposite corners (with optional corner radius), compiled into path commands',
  '平滑曲线步骤属性：从当前位置出发依次穿过 `points` 生成平滑曲线':
    'Smooth curve step properties: draws a smooth curve from the current cursor passing through `points` in order',
  '当前位置作为隐式起点，编译时通过向心 Catmull-Rom 样条转换为连续三次贝塞尔段，最终停留在 `points` 末点；`tension` 默认为 `1`，小于 `1` 更贴近折线、大于 `1` 更饱满':
    'Uses the current cursor as the implicit start point, compiles via centripetal Catmull-Rom splines into continuous cubic Bézier segments, and ends at the last point; `tension` defaults to `1` (smaller values hug the polyline, larger values curve more widely)',
  '当前位置之后依次穿过的目标点列表（顺序敏感）；仅有一个点时生成单段曲线':
    'Ordered list of target points to pass through after the current cursor; a single point produces a one-segment curve',
  '路径 `way` 简写数组，作为路径步骤序列的紧凑输入形态':
    'Compact `way` shorthand array representing a sequence of path steps',
  '目标点类型，默认为 `IRTarget`': 'Target point type; defaults to `IRTarget`',
  '贝塞尔控制点类型，默认为 `IRControlPoint`': 'Bézier control point type; defaults to `IRControlPoint`',
  '单轴直线目标类型，默认为 `IRAxisLineTarget`': 'Axis-line target type; defaults to `IRAxisLineTarget`',
  '路径 `way` 简写数组中的单个元素': 'A single item in a path `way` shorthand array',
  '坐标、极坐标或节点引用字符串会展开为 `line`（首项为 `move`）；`WayRelativeItem` 展开为相对偏移；`horizontalTo`/`verticalTo` 展开为单轴直线；折线、贝塞尔与弯曲算子与下一项合并；圆弧、整圆、整椭圆算子以上一项为圆心；`DrawWay.Cycle` 闭合当前子路径':
    'Coordinates, polar positions, and node reference strings expand to `line` (or `move` for the first item); `WayRelativeItem` expands to a relative offset; `horizontalTo`/`verticalTo` expand to axis lines; fold, Bézier, and bend operators combine with the next item; arc, circle, and ellipse operators center on the previous item; `DrawWay.Cycle` closes the current subpath',
  '路径 `way` 简写数组使用的关键字常量': 'Keyword constants used in path `way` shorthand arrays',
  '`Cycle` 表示闭合回起点；`Hv`、`Vh`、`Hvh`、`Vhv` 表示两段或三段正交折线；`Relative` 与 `Accumulate` 用于区分非累积与累积相对偏移项（请始终通过 `DrawWay.*` 引用，不要硬编码底层字符串）':
    '`Cycle` closes back to the start; `Hv`, `Vh`, `Hvh`, and `Vhv` represent two- or three-segment orthogonal bends; `Relative` and `Accumulate` distinguish non-accumulating and accumulating relative offsets (always reference via `DrawWay.*` rather than hardcoding strings)',
  "混合模式；省略或 `'normal'` 等价于普通 source-over 混合":
    "Blend mode; omitted or `'normal'` uses standard source-over compositing",
  '填充不透明度，范围 `[0, 1]`': 'Fill opacity in `[0, 1]`',
  '已解析的投影配置（预设已展开并与显式字段合并）；省略表示无投影':
    'Resolved drop shadow configuration (presets expanded and merged with explicit fields); omitted when there is no shadow',
  '描边不透明度，范围 `[0, 1]`': 'Stroke opacity in `[0, 1]`',
  可注册路径定义的解析与编译契约: 'Parsing and compilation contract for registerable path definitions',
  '完整路径 schema 的解析结果类型，决定编译上下文中 `path` 字段结构，默认为 `IRPathBase`':
    'Parsed output type of the path schema, determining the `path` field shape in the compile context; defaults to `IRPathBase`',
  '将路径编译为场景图元；返回 `null` 表示不产生输出':
    'Compiles the path into scene primitives; returns `null` to emit nothing',
  非空路径注册名称: 'Non-empty path registration name',
  '该路径的完整输入 schema': 'Complete input schema for this path',
  已解析的渲染无关宿主外观: 'Resolved renderer-agnostic host appearance',
  与本次编译一致的精度取整函数: 'Precision rounding helper matching the current compilation',
  '声明端点箭头定义，提供静态类型检查': 'Declares an endpoint arrow definition with static type checking',
  箭头几何与绘制定义: 'Arrow geometry and drawing definition',
  原样返回箭头定义: 'Returns the arrow definition unchanged',
  '声明标记形状定义，提供静态类型检查': 'Declares a mark shape definition with static type checking',
  标记几何与绘制定义: 'Mark geometry and drawing definition',
  原样返回标记定义: 'Returns the mark definition unchanged',
  '经 schema 解析后的路径配置类型，默认为 `IRPathBase`':
    'Path configuration type after schema parsing; defaults to `IRPathBase`',
  '路径名称、schema 与编译回调': 'Path name, schema, and compile callback',
  原样返回路径定义: 'Returns the path definition unchanged',
  '将路径标签位置简写换算为归一化比例，并补齐方向、距离和断线配置':
    'Converts path label position shorthands to normalized ratios and fills in side, distance, and interruption defaults',
  '默认位置为 `0.5`，距离和断口每侧留白均为 `4`；未指定 `side` 时，随线倾斜的标签居中，其余位于上方':
    'Defaults position to `0.5`, distance and gap clearance to `4`; when `side` is omitted, sloped labels default to center and others default to top',
  标签的几何放置配置: 'Geometric placement options for the label',
  '宿主是否允许自动断线；为 `true` 且标签居中时，省略的 `interrupt` 取 `true`，显式值始终优先':
    'Whether the host supports automatic interruption; when `true` and centered, omitted `interrupt` defaults to `true` while explicit values take precedence',
  补齐全部几何默认值后的标签放置配置: 'Label placement options with all geometric defaults filled in',
};

/** 缺少中文说明的翻译时阻止参考生成 */
export const translateDrawApiReference = (source: string): string => {
  const translated = translations[source];
  if (translated !== undefined) return translated;
  if (!/[\u3400-\u9fff]/u.test(source)) return source;

  throw new Error(`Missing Draw API translation: ${source}`);
};
