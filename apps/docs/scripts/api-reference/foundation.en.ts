/** @retikz/foundation 中文 JSDoc 的审阅后英文投影 */
const translations: Readonly<Record<string, string>> = {
  '按指定键浅选属性，跳过 undefined，保留 null 和其他值':
    'Picks the listed properties into a shallow copy, skipping undefined but retaining null and other values',
  待读取的源对象: 'Source object to read',
  要读取的属性键: 'Property keys to read',
  仅包含选中且有定义的属性的新对象: 'A new object containing only selected properties with defined values',
  '从候选属性中恰好选择一个，其余属性不能同时提供': 'Requires exactly one candidate property and excludes the others',
  候选属性集合: 'Candidate properties',
  属性比较允许展开的容器深度: 'Maximum container depth for property comparison',
  '展开普通对象或数组的最大层数，必须为非负安全整数；0 表示仅使用 Object.is':
    'Maximum levels of plain objects or arrays to expand; a non-negative safe integer. Zero uses only Object.is.',
  在有限深度内比较普通对象与数组的自身可枚举属性:
    'Compares own enumerable properties of plain objects and arrays up to a finite depth',
  '省略 options 时展开一层；到达深度上限及其他对象类型按 Object.is 比较。包含字符串与 symbol 键，数组长度和空位参与比较，不比较普通对象的 Object.prototype 与 null 原型差异，不修改输入':
    'Expands one level when options are omitted. Uses Object.is at the depth limit and for other object types. Includes string and symbol keys, array length and holes; ignores the difference between Object.prototype and null prototypes on plain objects. Does not mutate inputs.',
  '循环引用同样受深度限制，不提供无限递归或循环结构等价判断。访问器在遍历到对应属性时读取，属性顺序不参与比较':
    'Cycles also stop at the depth limit; no unbounded recursion or cyclic structural equivalence is provided. Accessors are read when reached; property order does not affect equality.',
  '深度无效或属性检查、读取失败时抛出 RetikzFoundationError，读取异常保留为 cause':
    'Throws RetikzFoundationError for invalid depth or failed property inspection or access, preserving access errors as cause',
  'ID 前缀，其后自动添加连字符；空前缀生成 -0、-1 等 ID':
    'ID prefix followed by an automatic hyphen; an empty prefix produces -0, -1, and so on',
  '从序号 0 开始分配 ID 的独立实例': 'Independent allocator instance starting at sequence number 0',
  '独立持有递增序号的 ID 分配器': 'ID allocator with an independent incrementing sequence',
  '用连字符连接前缀与从 0 开始的递增序号，不回收已分配编号':
    'Joins the prefix and an incrementing sequence number starting at 0 with a hyphen; allocated numbers are never reused',
  '创建使用固定前缀的实例级 ID 分配器': 'Creates an instance-level ID allocator with a fixed prefix',
  '每个实例独立计数，不使用全局状态；需要跨实例唯一性时，由调用方提供互不重叠的前缀命名域':
    'Each instance counts independently without global state; callers requiring uniqueness across instances must provide non-overlapping prefix namespaces',
  '分配器生命周期及已分配 ID 的保留由调用方负责': 'Callers manage allocator lifetimes and retain allocated IDs',
  '从左到右浅合并非 undefined 属性，返回新对象':
    'Shallowly merges non-undefined properties from left to right into a new object',
  '跳过 undefined 源和属性值，保留 null、false、0 和空字符串；后面的有效值优先，不递归合并或修改输入':
    'Skips undefined sources and property values while retaining null, false, 0, and empty strings; later defined values win, without recursive merging or input mutation',
  '过滤 undefined 属性后的新对象': 'New object with undefined properties omitted',
  '属性读取失败时抛出 RetikzFoundationError，原始异常保留为 cause':
    'Throws RetikzFoundationError if reading a property fails, preserving the original exception as cause',

  '递归比较两棵 JSON 数据树的结构和值': 'Recursively compares the structure and values of two JSON data trees',
  '对象属性顺序不影响结果，数组按顺序比较，标量使用 Object.is，因此 0 与 -0 不相等；不修改输入':
    'Ignores object property order, compares arrays in order, and uses Object.is for scalars, so 0 and -0 differ; does not mutate inputs',
  '调用方负责保证输入为合法 JSON 数据树；不执行合法性校验，不支持循环引用、Date、Map 或 class 实例':
    'Callers must provide valid JSON data trees; does not validate inputs or support cycles, Date, Map, or class instances',
  '左侧 JSON 数据树': 'Left JSON data tree',
  '右侧 JSON 数据树': 'Right JSON data tree',
  两侧结构和值是否相同: 'Whether both trees have the same structure and values',
  '属性写入策略；默认 {}，不筛除源属性': 'Property write strategy; defaults to {}, retaining all source properties',
  '使用默认错误码创建 Foundation 错误': 'Creates a Foundation error with the default error code',
  '使用结构化参数创建 Foundation 错误': 'Creates a Foundation error from structured options',
  '使用结构化参数创建领域错误，保留原始 cause':
    'Creates a domain error from structured options, preserving the original cause',
  '错误代码、消息、详情与可选的原始原因': 'Error code, message, details, and optional original cause',
  '使用默认错误码创建 Foundation 错误\n\n使用结构化参数创建 Foundation 错误':
    'Creates a Foundation error with the default error code\n\nCreates a Foundation error from structured options',
  待检查的字符串: 'String to validate',
  待检查的数值: 'Number to validate',
  错误消息中的字段名称: 'Field name used in error messages',
  '仅在校验失败时调用一次的领域错误工厂；返回的错误原样抛出，省略时使用 Foundation 错误':
    'Domain error factory called exactly once on validation failure; its result is thrown unchanged. Defaults to a Foundation error when omitted',
  '校验失败时抛出工厂返回的领域错误或 RetikzFoundationError；工厂自身抛出的异常原样传播':
    'Throws the factory result or RetikzFoundationError on validation failure; exceptions thrown by the factory propagate unchanged',
  拒绝非有限数值以及小于等于零的数值: 'Rejects non-finite numbers and numbers less than or equal to zero',
  用于创建快照的键值对: 'Key-value entries used to create the snapshot',
  '独立的只读 Map 包装；键和值仍共享原引用，不进行深冻结':
    'Independent readonly Map wrapper; keys and values retain their original references and are not deeply frozen',
  提供已知字符串值的枚举对象: 'Enum object providing known string values',
  '接受已知枚举值或自定义非空白字符串的 schema': 'Schema accepting known enum values or custom non-blank strings',
  '支持命名颜色、transparent、十六进制、逗号分隔的 rgb/rgba/hsl/hsla 和空格分隔的 rgb/hsl；不解析 currentColor 或 var 等环境相关表达式':
    'Supports named colors, transparent, hexadecimal notation, comma-separated rgb/rgba/hsl/hsla, and space-separated rgb/hsl; does not resolve environment-dependent expressions such as currentColor or var',
  '静态 CSS 颜色字符串': 'Static CSS color string',
  '归一化 sRGB 通道与 alpha；无效或不支持的颜色返回 null':
    'Normalized sRGB channels and alpha; returns null for invalid or unsupported colors',
  '可带透明度的静态 CSS 前景色': 'Static CSS foreground color, optionally with alpha',
  '必须完全不透明的静态 CSS 底色': 'Static CSS backdrop that must be fully opaque',
  '闭区间 0..1 内的有限合成权重': 'Finite compositing weight in the inclusive range 0..1',
  六位小写十六进制不透明颜色: 'Opaque color in six-digit lowercase hexadecimal notation',
  '颜色不支持、底色含透明度或权重越界时抛出 RetikzFoundationError':
    'Throws RetikzFoundationError for unsupported colors, a translucent backdrop, or an out-of-range weight',
  待判断的动态值: 'Dynamic value to inspect',
  '是否为 RetikzError 实例；返回 true 时收窄类型':
    'Whether the value is a RetikzError instance; narrows the type when true',
  "错误消息中用于定位根值的路径，默认 'value'":
    "Path used to locate the root value in error messages; defaults to 'value'",
  "错误消息中用于定位当前值的路径，默认 'value'":
    "Path used to locate the current value in error messages; defaults to 'value'",
  提供属性值的对象类型: 'Object type that provides the property values',
  待比较的实际类型: 'Actual type being compared',
  作为比较基准的预期类型: 'Expected type used as the comparison baseline',
  已知字符串字面量的联合类型: 'Union of known string literals',
  待调整属性的对象类型: 'Object type whose properties are adjusted',
  需要设为必填的属性键: 'Property keys made required',
  需要设为可选的属性键: 'Property keys made optional',
  数组元素类型: 'Array element type',
  'Map 键类型': 'Map key type',
  'Map 值类型': 'Map value type',
  被合并的对象类型: 'Object type being merged',
  被浅合并的对象类型: 'Object type being shallowly merged',
  输入值的静态类型: 'Static type of the input value',
  '已知字符串值的 const object enum 类型': 'Const-object enum type of known string values',
  错误分类代码的字符串类型: 'String type of the error classification code',
  与错误代码关联的结构化详情类型: 'Structured detail type associated with the error code',
  'Foundation 错误码的具体字面量类型': 'Concrete literal type of a Foundation error code',
  '与 Foundation 错误码关联的结构化详情类型': 'Structured detail type associated with a Foundation error code',
  导致当前错误的原始异常或值: 'Original exception or value that caused this error',
  结构化错误的分类代码: 'Classification code of the structured error',
  与错误代码关联的结构化错误详情: 'Structured error details associated with the error code',
  面向调用方的错误消息: 'Error message for the caller',
  属性浅合并的写入策略: 'Write policy for shallow property merging',
  '决定源属性是否参与写入；首次写入也调用，返回 false 时保留已有值':
    'Decides whether a source property is written; also runs for initial writes, and false preserves any existing value',
  '从左到右浅合并对象的自身可枚举属性，返回新对象':
    'Shallowly merges own enumerable properties from left to right into a new object',
  '包含字符串与 symbol 键，跳过 undefined 源；默认保留所有属性值，不递归合并或修改输入':
    'Includes string and symbol keys and skips undefined sources; preserves all property values by default without recursively merging or mutating inputs',
  按优先级从低到高排列的源对象: 'Source objects ordered from lowest to highest priority',
  属性写入策略: 'Property write policy',
  '可能经过过滤的新对象，因此返回类型为 `Partial<T>`':
    'A new, potentially filtered object, hence the `Partial<T>` return type',
  '属性读取或策略回调失败时抛出 RetikzFoundationError，原始异常保留为 cause':
    'Throws RetikzFoundationError when reading a property or invoking the policy fails, preserving the original exception as cause',
  'Retikz 结构化领域错误的基础骨架': 'Base structure for Retikz structured domain errors',
  'Foundation 原子契约失败的统一结构化错误': 'Unified structured error for Foundation atomic-contract failures',
  双向检查两个类型是否等价: 'Bi-directionally checks whether two types are equivalent',
  '字符串键 JSON 对象': 'String-keyed JSON object',
  '单个递归 JSON 值；readonly 数组允许 const Source 在 parse 边界直接收窄':
    'A single recursive JSON value. Readonly arrays allow const sources to narrow directly at the parse boundary.',
  至少包含一个元素的只读数组: 'Readonly array with at least one element',
  '保留已知字符串提示，同时接受任意字符串': 'Preserves known-string suggestions while accepting any string',
  '归一化 sRGB 颜色与 alpha': 'Normalized sRGB color with alpha',
  '不透明度，范围 0~1': 'Opacity in the range 0–1',
  '蓝色通道，范围 0~1': 'Blue channel in the range 0–1',
  '绿色通道，范围 0~1': 'Green channel in the range 0–1',
  '红色通道，范围 0~1': 'Red channel in the range 0–1',
  'Retikz 结构化领域错误的基础构造参数': 'Base construction parameters for a Retikz structured domain error',
  'Foundation 包稳定错误码取值': 'Stable Foundation package error-code values',
  '取得对象所有 value 的联合类型': 'Obtains the union of all object values',
  '将指定属性收窄为必填，同时保留其余属性':
    'Narrows selected properties to required while preserving the remaining properties',
  '将指定属性扩展为可选，同时保留其余属性':
    'Makes selected properties optional while preserving the remaining properties',
  '字符串键 JSON 对象 schema': 'Schema for a string-keyed JSON object',
  '递归 JSON 值 schema': 'Schema for recursive JSON values',
  '非空白字符串 schema': 'Schema for non-blank strings',
  '非负整数 schema': 'Schema for non-negative integers',
  '非负数 schema': 'Schema for non-negative numbers',
  '闭区间 0..1 内的归一化数值 schema': 'Schema for normalized numbers in the closed interval 0..1',
  '正整数 schema': 'Schema for positive integers',
  '正数 schema': 'Schema for positive numbers',
  'Foundation 包稳定错误码': 'Stable Foundation package error codes',
  '静态 CSS 命名颜色对应的小写十六进制清单': 'Lowercase hexadecimal values for static named CSS colors',
  '仅包含 `parseStaticCssColor()` 支持的命名颜色，不包含 transparent、函数和十六进制写法':
    'Contains only named colors supported by `parseStaticCssColor()`; excludes transparent, functions, and hexadecimal notation.',
  拒绝空串和全空白字符串: 'Rejects empty and all-whitespace strings',
  '断言一棵外部数据树只使用普通对象、普通数组与安全属性描述符':
    'Asserts that an external data tree uses only plain objects, plain arrays, and safe property descriptors',
  待检查的外部数据树: 'External data tree to inspect',
  错误消息中用于定位根值的路径: 'Path used to locate the root value in error messages',
  '叶子值域由调用方 schema 校验；本函数只在读取属性前排除原型对象、accessor、symbol、异常数组与循环引用':
    'The caller schema validates leaf values. This function only excludes prototype objects, accessors, symbols, exotic arrays, and cycles before reading properties.',
  拒绝不是严格大于零的有限数值: 'Rejects finite numbers that are not strictly greater than zero',
  '校验 JSON 安全的普通数据，创建脱离原输入的深冻结副本':
    'Validates JSON-safe plain data and creates a deeply frozen copy detached from the original input',
  '待复制的 JSON 安全数据': 'JSON-safe data to copy',
  错误消息中用于定位当前值的路径: 'Path used to locate the current value in error messages',
  与输入结构相同但不共享可变对象的深冻结副本:
    'Deeply frozen copy with the same structure as the input but no shared mutable objects',
  '把静态 CSS 前景色按权重预合成到不透明静态底色':
    'Pre-composites a static CSS foreground color onto an opaque static backdrop by weight',
  '前景自身 alpha 与 weight 相乘，再按 source-over sRGB 得到不含透明度的确定性颜色':
    'Multiplies the foreground alpha by weight, then uses source-over sRGB compositing to produce a deterministic opaque color.',
  '从已知 const object enum 建立保留提示的开放非空字符串 schema':
    'Creates an open non-blank string schema with suggestions from a known const-object enum',
  '创建不暴露写方法的 Map 浅快照': 'Creates a shallow Map snapshot that exposes no mutating methods',
  '输入 entries 会复制到独立存储；迭代与查询保持原生 Map 语义，`forEach` 的 owner 参数返回只读快照自身':
    'Copies input entries into independent storage while preserving native Map iteration and lookup semantics; the `forEach` owner argument is the readonly snapshot itself.',
  '判断动态值是否继承自 Retikz 结构化领域错误':
    'Determines whether a dynamic value inherits from a Retikz structured domain error',
  '解析无需宿主环境即可确定的静态 CSS color 子集':
    'Parses the static CSS color subset that can be resolved without a host environment',
  '相对明确根对象的属性路径；字符串为对象属性，数字为数组下标':
    'Property path relative to a known root object; strings address object properties and numbers address array indices',
  按路径段内容与类型判断两条属性路径是否相等:
    'Checks whether two property paths match in both segment values and segment types',
  左侧属性路径: 'Left property path',
  右侧属性路径: 'Right property path',
  '长度、每段值及字符串/数字类型均完全一致时返回 true':
    'Returns true when length, every segment value, and string/number types all match',
  '判断属性路径是否以指定前缀开头（包含前缀自身）':
    'Checks whether a property path starts with the given prefix (including the prefix itself)',
  待检查的完整属性路径: 'Full property path to check',
  预期的前缀路径: 'Expected prefix path',
  '`path` 的前 `prefix.length` 段与 `prefix` 逐段相等时返回 true':
    'Returns true when the first `prefix.length` segments of `path` match `prefix` segment by segment',
  逐段比较两条属性路径的顺序: 'Compares two property paths segment by segment',
  '数字段按数值大小排序并排在字符串段之前，字符串段按码点顺序比较；前缀相同时祖先路径排在后代之前':
    'Numeric segments compare numerically and sort before string segments; string segments compare by code point, and ancestors sort before descendants when sharing a prefix.',
  '负数表示 `left` 靠前，0 表示相等，正数表示 `right` 靠前':
    'Negative when `left` sorts first, 0 when equal, positive when `right` sorts first',
  '将属性路径编码为可用于 Map 键的稳定字符串，保留数字与字符串段的区别':
    'Encodes a property path into a stable Map key string while distinguishing number segments from string segments',
  待编码的属性路径: 'Property path to encode',
  'JSON 编码后的路径键字符串': 'JSON-encoded path key string',
  '将属性路径格式化为可读的属性访问表达式，空路径显示为 `$`':
    'Formats a property path into a readable property-access expression, rendering an empty path as `$`',
  待格式化的属性路径: 'Property path to format',
  '可读路径字符串；合法标识符用点号连接，数组下标与特殊键名使用方括号':
    'Readable path string; valid identifiers use dot notation while array indices and special keys use brackets',
  '沿属性路径读取 JSON 数据的自身属性；路径段与容器类型不匹配或属性缺失时返回 undefined':
    'Reads an own property along a path in JSON data; returns undefined on container/segment mismatch or missing properties',
  读取起点: 'Root value to read from',
  相对根对象的属性路径: 'Property path relative to the root object',
  '目标位置的值；数组仅接受非负安全整数下标，普通对象仅接受字符串自身属性键，否则返回 undefined':
    'Value at the target location; arrays accept only non-negative safe integer indices and plain objects accept only own string keys, otherwise returns undefined',
  '一次 owner 执行阶段的确定性工作量记录': 'Deterministic workload record for one execution phase of an owner',
  '发出记录的 owner': 'Owner that emitted the record',
  被观测的执行阶段: 'Observed execution phase',
  阶段使用的计数单位: 'Counting unit used by the phase',
  阶段的完成方式: 'Outcome describing how the phase completed',
  '本阶段访问的实体 occurrence 数': 'Number of entity occurrences visited in this phase',
  '本阶段复用的实体 occurrence 数': 'Number of entity occurrences reused in this phase',
  '本阶段发生变化的实体 occurrence 数': 'Number of entity occurrences changed in this phase',
  '接收 owner 性能记录的同步出口': 'Synchronous sink receiving owner performance trace records',
  '携带 owner 的性能记录': 'Performance trace record emitted by an owner',
  '无返回值；异常由调用方隔离': 'No return value; exceptions are isolated by the caller',
};

/** 将中文 JSDoc 投影为英文文案，缺少审阅后的映射时终止生成 */
export const translateFoundationApiReference = (source: string): string => {
  if (!/[\u3400-\u9fff]/u.test(source)) return source;

  const translation = translations[source];
  if (translation) return translation;

  throw new Error(`缺少 @retikz/foundation API Reference 的审阅后英文翻译：${source}`);
};
