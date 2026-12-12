import type { IRNode, IRPath, IRScope, IRShapeValue, IRNodeLabel, IRPathLabel } from '@retikz/core';
import type {
  FieldModel,
  FieldMeasurementType,
  DataRecord,
  IRDataFieldDefinition,
  IRDataScalarValue,
  ScaleResolution,
  ScaleResolveContext,
} from '@retikz/data';
import type { JsonValue, ValueOf, WithOptionalProperties } from '@retikz/foundation';

import type { IRPlot, IRPlotChannel, IRPlotMark, IRPlotScaleOperation, LegendChannelValue } from '../schemas';
import type { DimensionRole } from './coordinate';
import type { ChannelScaleResolution, ChannelScaleResolveContext } from './scale';

/** 通道解析可见的 palette 默认值；由 IRPlot.defaultPlot 在 lowering 前解析 */
export type ChannelPaletteContext = {
  /** 分类 scale 默认颜色 */
  categorical: ReadonlyArray<string>;
  /** 无 color 编码的 mark / series 默认颜色 */
  series: ReadonlyArray<string>;
  /** 连续单向色阶默认 scheme */
  sequential: string;
  /** 发散色阶默认 scheme */
  diverging: string;
  /** 分类 shape 通道默认形状 */
  shape: ReadonlyArray<IRShapeValue>;
};

/**
 * 通道解析器的输出值
 * @description 通道 definition 只产运行时值，不进入 IRPlot / core IR；对象值若需要支持，必须先明确 JSON 契约与落点
 */
export type ChannelValue = JsonValue;

/**
 * 逐行通道值解析器；返回 undefined 表示该行不应用该通道
 * @template T 通道解析、传递或整层共享的视觉值类型
 * @param row 当前图元使用的数据行
 * @returns 该行的视觉值；undefined 表示该行不应用此通道
 */
export type ChannelValueResolver<T extends ChannelValue = ChannelValue> = (row: DataRecord) => T | undefined;

/**
 * 从当前数据行生成标签文本的运行时回调，不写入 IR
 * @param row 当前图元使用的数据行
 * @returns 该行的标签文本
 */
export type LabelResolver = (row: DataRecord) => string;

/**
 * 通道 definition 类型
 * @description 按最终消费面分类：position 由坐标系 role 消费，mark 由 mark lowering 按图元语义消费，
 *   scope / node / path 直接落到 core IRScope / IRNode / IRPath
 */
export const ChannelDefinitionKind = {
  /** 位置通道：由坐标系 role 消费 */
  Position: 'position',
  /** 附属标签的字段外观通道 */
  Label: 'label',
  /** Mark 通道：解析后交给 mark definition 按图元语义消费 */
  Mark: 'mark',
  /** Scope 通道：解析后直接交付到 core IRScope 级联属性或 every-X 默认 */
  Scope: 'scope',
  /** Node 通道：解析后直接交付到 core IRNode 属性 */
  Node: 'node',
  /** Path 通道：解析后直接交付到 core IRPath 属性 */
  Path: 'path',
} as const;

/** 通道 definition 类型值 */
export type ChannelDefinitionKind = ValueOf<typeof ChannelDefinitionKind>;

/** Node 通道交付上下文：definition 可据 mark / row / point 形态决定是否落值 */
export type NodeChannelDeliveryContext = {
  /** 正在下沉的 mark */
  mark: IRPlotMark;
  /** 当前真实数据行；独立实例没有数据行 */
  row: DataRecord | undefined;
  /** point mark 的具体 node 形态；文本点和 glyph 点的可写样式不同 */
  nodeKind: 'pointGlyph' | 'pointText' | 'cell';
};

/** 单个 Node 通道的交付项：读取固定值或真实数据行，再把值落到 core IRNode */
export type NodeChannelDelivery = {
  /** 通道名（诊断 / 调试用；不参与 IR） */
  channel: string;
  /** 省略 row 时仅固定属性可产生值；返回 undefined 时不应用该通道 */
  resolver: (row?: DataRecord) => ChannelValue | undefined;
  /** 把解析值落到 core IRNode 的既有属性 */
  deliver: (node: IRNode, value: ChannelValue, context: NodeChannelDeliveryContext) => void;
};

/** Path 通道交付上下文：definition 可据 mark / row / path 形态决定是否落值 */
export type PathChannelDeliveryContext = {
  /** 正在下沉的 mark */
  mark: IRPlotMark;
  /** 当前数据行；series / 聚合 path 暂以代表行传入 */
  row: DataRecord;
};

/** 单个 Path 通道的逐行交付项：从 row 取值，再把值落到 core IRPath */
export type PathChannelDelivery = {
  /** 通道名（诊断 / 调试用；不参与 IR） */
  channel: string;
  /** 逐行通道值解析器；undefined = 该行不应用、path 用默认 */
  resolver: ChannelValueResolver;
  /** 把解析值落到 core IRPath 的既有属性 */
  deliver: (path: IRPath, value: ChannelValue, context: PathChannelDeliveryContext) => void;
};

/** Scope 通道交付上下文：definition 可据 mark / layer rows 决定如何设置整层默认值 */
export type ScopeChannelDeliveryContext = {
  /** 正在下沉的 mark */
  mark: IRPlotMark;
  /** 当前 mark 使用的数据行 */
  rows: ReadonlyArray<DataRecord>;
};

/** 单个 Scope 通道的交付项：把解析值落到 core IRScope */
export type ScopeChannelDelivery = {
  /** 通道名（诊断 / 调试用；不参与 IR） */
  channel: string;
  /** 已解析的整层通道值 */
  value: ChannelValue;
  /** 把解析值落到 core IRScope 的级联属性或 every-X 默认 */
  deliver: (scope: IRScope, value: ChannelValue, context: ScopeChannelDeliveryContext) => void;
};

/**
 * 通道 scale 描述符：legend 据此画 swatch / ramp / 分箱 / 梯度符号
 * @description lowering 内部类型，不进 IR。resolver 与 legend 共读同一 descriptor，保证图例与实绘同源
 */
export type ScaleDescriptor = {
  /** 图元实际使用的数学映射，图例按通道解释而不重建算法 */
  mapping?: ScaleResolution;
  /** 描述的非位置通道（color / size / opacity / shape / 自定义通道） */
  channel: LegendChannelValue;
  /** 绑定 scale 的 type 串 */
  scaleType: string;
  /** 域：连续 = [min, max]、分类 = 类别序、离散化 = 边界 / 类别 */
  domain: ReadonlyArray<IRDataScalarValue>;
  /** 值域：色串 / 半径 / 不透明度 / shape 名 */
  range: ReadonlyArray<JsonValue>;
  /** 未绑定分类颜色时，mark 使用的有效默认颜色 */
  defaultColor?: string;
  /** 绑定字段名；常量通道无字段 */
  field?: string;
  /** 绑定字段类型；常量 / 类型未知时省略 */
  fieldType?: FieldMeasurementType;
  /** 绑定 scale 名；legend.scale 据此在同通道多 scale 时消歧 */
  scaleName?: string;
  /** color scale 的 legend 解析结果；仅 color-like mark 通道需要 */
  colorScale?: ChannelScaleResolution;
};

/** 标签通道共用的 Core 投递目标 */
export type LabelChannelTarget = IRNodeLabel | IRPathLabel;

/** 保留声明索引的标签样式投递 */
export type LabelChannelDelivery = {
  /** 原始标签索引 */
  index: number;
  /** 已绑定宿主与诊断上下文的逐行投递 */
  apply: (label: LabelChannelTarget, row: DataRecord) => void;
};

/**
 * 一个 mark 下沉时消费的通道集合
 * @description `values` 存放按名字索引的求值器（如 color / label 这种 mark 需要特殊消费的通道）；
 *   `defaults` 存放同名默认值；`scopeDeliveries` / `nodeDeliveries` / `pathDeliveries`
 *   存放直接落到 core IRScope / IRNode / IRPath 的通道交付项
 */
export type MarkChannels = {
  /** 按原始标签索引投递的字段样式 */
  labelDeliveries?: ReadonlyArray<LabelChannelDelivery>;
  /** 按通道名称索引的逐行视觉值解析函数 */
  values?: Readonly<Record<string, ChannelValueResolver>>;
  /** 未应用逐行编码时由 mark 消费的通道默认值 */
  defaults?: Readonly<Record<string, ChannelValue>>;
  /** 应用于整层 Scope 的共享通道交付项 */
  scopeDeliveries?: ReadonlyArray<ScopeChannelDelivery>;
  /** 应用于各 Node 图元的逐行通道交付项 */
  nodeDeliveries?: ReadonlyArray<NodeChannelDelivery>;
  /** 应用于各 Path 图元的逐行通道交付项 */
  pathDeliveries?: ReadonlyArray<PathChannelDelivery>;
  /** 与实际通道映射同源的图例尺度描述 */
  descriptors?: ReadonlyArray<ScaleDescriptor>;
};

/**
 * 获取字段通道绑定的字段路径
 * @param channel 通道绑定（字段名字符串或 `{ field, scale }` 对象）
 * @returns 对应的数据字段路径
 */
export const channelField = (channel: IRPlotChannel): string => (typeof channel === 'string' ? channel : channel.field);

/**
 * 获取字段通道绑定中显式指定的比例尺名称
 * @param channel 通道绑定（字段名字符串或 `{ field, scale }` 对象）
 * @returns 显式绑定的比例尺名称；使用字段名简写时返回 `undefined`
 */
export const channelScale = (channel: IRPlotChannel): string | undefined =>
  typeof channel === 'string' ? undefined : channel.scale;

/** 字段收集器：把 mark / transform 声明中引用外部数据源的字段加入集合 */
export type FieldCollector = {
  /** 加入一个字段名；undefined 表示该位置没有字段引用 */
  addField: (field?: string) => void;
  /** 一次加入多个字段名；undefined 会被跳过 */
  addFields: (...fields: Array<string | undefined>) => void;
  /** 加入编码引用的字段路径，固定属性不经过字段收集器 */
  addChannel: (channel?: IRPlotChannel) => void;
};

/**
 * 单通道解析结果：逐行通道值函数 + 供 legend 的可复用 descriptor
 * @template T 通道解析、传递或整层共享的视觉值类型
 */
export type ChannelResolution<T> = {
  /** 逐行通道值解析器 */
  resolver: (row: DataRecord) => T | undefined;
  /** scale descriptor；常量 value 编码通常不入 legend */
  descriptor?: ScaleDescriptor;
};

/**
 * 通道的输出空间定义
 * @description 按输出值类型区分默认区间或符号调色板，避免不兼容的值域组合
 */
export type ChannelOutputSpace =
  | {
      /** 颜色输出空间 */
      outputKind: 'color';
    }
  | {
      /** 数值输出空间 */
      outputKind: 'number';
      /** 数值通道缺省的输出区间 */
      range: readonly [number, number];
      /** 是否将连续映射结果限制在输出区间内 */
      clamp?: boolean;
    }
  | {
      /** 符号形状输出空间 */
      outputKind: 'symbol';
      /** 符号通道可选用的形状序列 */
      palette: ReadonlyArray<IRShapeValue>;
    }
  | {
      /** 布尔输出空间 */
      outputKind: 'boolean';
    }
  | {
      /** 数组输出空间 */
      outputKind: 'array';
    }
  | {
      /** 对象输出空间 */
      outputKind: 'object';
    }
  | {
      /** 任意 JSON 值输出空间 */
      outputKind: 'json';
    };

/** 通道提交给数学映射的输入与字段语义 */
export type ChannelScaleMappingContext = Partial<ScaleResolveContext> & {
  /** 消费方已确定的字段语义 */
  fieldType?: FieldMeasurementType;
};

/** 通道解析上下文：当前 Plot、有效数据行与完整字段模型 */
export type ChannelDefinitionResolveContext = {
  /** 解析数学映射；通道负责默认配置、输出校验和展示语义 */
  resolveScaleMapping: (operation: IRPlotScaleOperation, context?: ChannelScaleMappingContext) => ScaleResolution;
  /** 当前通道所属的完整 Plot 源描述 */
  node: IRPlot;
  /** 当前解析作用域内的有效数据行 */
  rows: Array<DataRecord>;
  /** 当前数据的完整字段模型；未定类型字段仍保留 */
  model: FieldModel;
  /** 解析 channel scale；由 resolve 层注入，provider 不直接依赖 scale resolver */
  resolveChannelScale: (
    operation: IRPlotScaleOperation,
    values: Array<unknown>,
    context: ChannelScaleResolveContext,
  ) => ChannelScaleResolution;
  /** 按 IR data.model 的 order 计算分类 domain；由 resolve 层注入 */
  resolveCategoryDomain: (
    values: Array<unknown>,
    order?: NonNullable<IRDataFieldDefinition['order']>,
  ) => Array<string | number>;
  /** 按注册名称取得从归一化位置到颜色的插值函数 */
  resolveColorScheme: (name: string) => (t: number) => string;
  /** 当前主题提供的分类与连续颜色上下文 */
  palette?: ChannelPaletteContext;
};

/** Node 通道 definition 使用的窄运行时上下文 */
export type NodeChannelDefinitionResolveContext = ChannelDefinitionResolveContext;

/** Path 通道 definition 使用的窄运行时上下文 */
export type PathChannelDefinitionResolveContext = ChannelDefinitionResolveContext;

/** Scope 通道 definition 使用的窄运行时上下文 */
export type ScopeChannelDefinitionResolveContext = ChannelDefinitionResolveContext;

/**
 * Mark 通道解析结果：塞入 MarkChannels.values，由 mark definition 自行消费
 * @template T 通道解析、传递或整层共享的视觉值类型
 */
export type MarkChannelResolution<T extends ChannelValue = ChannelValue> = {
  /** 逐行通道值解析器 */
  resolver: ChannelValueResolver<T>;
  /** 默认值，供 mark 在无字段编码时上提到 nodeDefault / pathDefault */
  defaultValue?: ChannelValue;
  /** 可选 legend descriptor */
  descriptor?: ScaleDescriptor;
};

/**
 * Scope 通道解析结果：整层共享值 + 可选 legend descriptor
 * @template T 通道解析、传递或整层共享的视觉值类型
 */
export type ScopeChannelResolution<T extends ChannelValue = ChannelValue> = {
  /** 整层共享的通道值 */
  value: T;
  /** 可选 legend descriptor */
  descriptor?: ScaleDescriptor;
};

/**
 * 从当前图元读取通道绑定
 * @param mark 当前待解析的图元
 * @returns 通道绑定；未绑定时返回 undefined
 */
export type ChannelBindingResolver = (mark: IRPlotMark) => IRPlotChannel | undefined;

/**
 * 通道 definition 的公共基座
 * @template TKind 决定通道消费方式的类型判别值
 */
type BaseChannelDefinition<TKind extends ChannelDefinitionKind> = {
  /** 通道注册键 */
  channel: string;
  /** 通道类型：position / mark / scope / node / path */
  kind: TKind;
};

/** 位置通道消费数学映射时必须确定的语义 */
export type PositionScalePolicy = {
  /** 映射在位置空间中的连续性 */
  continuity: 'continuous' | 'discrete';
  /** 是否允许 interval 或闭合面积使用零基线 */
  allowsBaseline: boolean;
  /** 轴刻度的展示类型 */
  tickKind?: 'number' | 'time' | 'category';
  /** 在半径平方空间处理留白 */
  padding?: 'radial';
};

/** 位置通道定义：角色由 CoordinateDefinition.roles 提供，本 definition 只承接统一命名和绑定读取 */
export type PositionChannelDefinition = BaseChannelDefinition<typeof ChannelDefinitionKind.Position> & {
  /** 该位置通道明确接受的数学映射及消费策略 */
  scales?: Readonly<Partial<Record<string, PositionScalePolicy>>>;
  /** 坐标系 role 名 */
  role: DimensionRole;
  /** 从 mark 上读取该位置角色的 channel 绑定 */
  pick: ChannelBindingResolver;
};

/**
 * Mark 通道定义：解析成 MarkChannels.values/defaults，供 mark definition 消费
 * @template T 通道解析、传递或整层共享的视觉值类型
 */
export type MarkChannelDefinition<T extends ChannelValue = ChannelValue> = BaseChannelDefinition<
  typeof ChannelDefinitionKind.Mark
> & {
  /** 结合数据上下文与图元绑定，返回逐行解析器及可选图例描述；无绑定时返回 undefined */
  resolve: (ctx: ChannelDefinitionResolveContext, mark: IRPlotMark) => MarkChannelResolution<T> | undefined;
};

/**
 * Node 通道定义（运行时对象，不进 IR）
 * @description 解析通道值后直接落到 core IRNode 既有属性。`size`、`shape`、`opacity` 这类点图元属性属于这一类
 * @template T 通道解析、传递或整层共享的视觉值类型
 */
export type NodeChannelDefinition<T extends ChannelValue = ChannelValue> = BaseChannelDefinition<
  typeof ChannelDefinitionKind.Node
> & {
  /** 输出空间与默认范围或调色板 */
  output: ChannelOutputSpace;
  /** 图例呈现形式（如 `size` 对应分级符号、`opacity` 对应连续色带、`shape` 对应符号）；无图例时省略 */
  legend?: 'swatch' | 'ramp' | 'size' | 'symbol';
  /** 结合数据上下文与图元绑定，返回逐行解析器及可选图例描述；无绑定时返回 undefined */
  resolve: (ctx: NodeChannelDefinitionResolveContext, mark: IRPlotMark) => ChannelResolution<T> | undefined;
  /**
   * 把逐行解析值落到 core IRNode 的既有属性
   * @description 不写 position / 几何；新渲染能力应先下沉到 core
   */
  deliver: (node: IRNode, value: T, context: NodeChannelDeliveryContext) => void;
};

/**
 * Scope 通道定义（运行时对象，不进 IR）
 * @description 用于一一落到 core IRScope 既有属性，或写入 `nodeDefault` / `pathDefault` / `labelDefault` / `arrowDefault`。
 *   它表达“这一层共享默认值”；逐 datum 的属性应使用 NodeChannelDefinition / PathChannelDefinition
 * @template T 通道解析、传递或整层共享的视觉值类型
 */
export type ScopeChannelDefinition<T extends ChannelValue = ChannelValue> = BaseChannelDefinition<
  typeof ChannelDefinitionKind.Scope
> & {
  /** 输出空间 + 默认范围 / 调色板 */
  output: ChannelOutputSpace;
  /** legend 形态；无 legend 的通道省略 */
  legend?: 'swatch' | 'ramp' | 'size' | 'symbol';
  /** 结合数据上下文与图元绑定，返回整层共享值及可选图例描述；无绑定时返回 undefined */
  resolve: (ctx: ScopeChannelDefinitionResolveContext, mark: IRPlotMark) => ScopeChannelResolution<T> | undefined;
  /** 把解析值落到 core IRScope 的既有属性或 every-X 默认 */
  deliver: (scope: IRScope, value: T, context: ScopeChannelDeliveryContext) => void;
};

/**
 * Path 通道定义（运行时对象，不进 IR）
 * @description 用于一一落到 core IRPath 既有标量属性的通道，例如 strokeWidth / opacity 这类路径级属性。
 *   `color` 这种不同 mark 会映射到 node fill、path stroke 或 path fill 的通道应保持为 MarkChannelDefinition
 * @template T 通道解析、传递或整层共享的视觉值类型
 */
export type PathChannelDefinition<T extends ChannelValue = ChannelValue> = BaseChannelDefinition<
  typeof ChannelDefinitionKind.Path
> & {
  /** 输出空间与默认范围或调色板 */
  output: ChannelOutputSpace;
  /** 图例呈现形式（如 `opacity` 对应连续色带、`strokeWidth` 对应分级符号）；无图例时省略 */
  legend?: 'swatch' | 'ramp' | 'size' | 'symbol';
  /** 结合数据上下文与图元绑定，返回逐行解析器及可选图例描述；无绑定时返回 undefined */
  resolve: (ctx: PathChannelDefinitionResolveContext, mark: IRPlotMark) => ChannelResolution<T> | undefined;
  /** 把逐行解析值落到 core IRPath 的既有属性 */
  deliver: (path: IRPath, value: T, context: PathChannelDeliveryContext) => void;
};

/** 标签几何宿主，沿用 Core 的两个标签消费面 */
export type LabelHost = 'node' | 'geometry';

/** 标签字段通道定义，内置与自定义共用注册、解析和投递入口 */
export type LabelChannelDefinition = BaseChannelDefinition<typeof ChannelDefinitionKind.Label> & {
  /** 允许消费本通道的标签宿主 */
  hosts: ReadonlyArray<LabelHost>;
  /** 根据字段绑定与宿主解析逐行值 */
  resolve: (
    context: ChannelDefinitionResolveContext,
    binding: IRPlotChannel,
    host: LabelHost,
    mark: IRPlotMark,
  ) => ChannelResolution<ChannelValue>;
  /** 将确定值写入 Core 标签 */
  deliver: (label: LabelChannelTarget, value: ChannelValue, host: LabelHost) => void;
};

/**
 * 通道定义：所有通道类型共用的 registry 元素
 * @template T 通道解析、传递或整层共享的视觉值类型
 */
export type ChannelDefinition<T extends ChannelValue = ChannelValue> =
  | LabelChannelDefinition
  | PositionChannelDefinition
  | MarkChannelDefinition<T>
  | ScopeChannelDefinition<T>
  | NodeChannelDefinition<T>
  | PathChannelDefinition<T>;

/**
 * 定义通用通道，按 `kind` 决定解析后进入 position、label、mark、scope、node 或 path 消费路径
 * @template T 原样返回的具体通道定义类型
 * @param def 包含种类判别、绑定读取或解析回调的通道定义
 * @returns 原样返回传入的通道定义对象
 */
export const defineChannel = <T extends ChannelDefinition>(def: T): T => def;

/**
 * 定义一个 Scope 通道（保留 resolve / deliver 的输出强类型）
 * @template T 通道解析、传递或整层共享的视觉值类型
 * @param def 通道定义；kind 可省略，返回时固定为对应种类
 * @returns 补充种类判别后的新定义对象；回调保持原引用
 */
export const defineScopeChannel = <T extends ChannelValue>(
  def: WithOptionalProperties<ScopeChannelDefinition<T>, 'kind'>,
): ScopeChannelDefinition<T> => ({ ...def, kind: ChannelDefinitionKind.Scope });

/**
 * 定义一个 Node 通道（对齐 defineScale / defineCoordinate / defineTransform；保留 resolve / deliver 的输出强类型）
 * @template T 通道解析、传递或整层共享的视觉值类型
 * @param def 通道定义；kind 可省略，返回时固定为对应种类
 * @returns 补充种类判别后的新定义对象；回调保持原引用
 */
export const defineNodeChannel = <T extends ChannelValue>(
  def: WithOptionalProperties<NodeChannelDefinition<T>, 'kind'>,
): NodeChannelDefinition<T> => ({ ...def, kind: ChannelDefinitionKind.Node });

/**
 * 定义一个 Path 通道（对齐 defineNodeChannel；保留 resolve / deliver 的输出强类型）
 * @template T 通道解析、传递或整层共享的视觉值类型
 * @param def 通道定义；kind 可省略，返回时固定为对应种类
 * @returns 补充种类判别后的新定义对象；回调保持原引用
 */
export const definePathChannel = <T extends ChannelValue>(
  def: WithOptionalProperties<PathChannelDefinition<T>, 'kind'>,
): PathChannelDefinition<T> => ({ ...def, kind: ChannelDefinitionKind.Path });

/** registry / options 注入用的通用宽类型 */
export type AnyChannelDefinition =
  | LabelChannelDefinition
  | PositionChannelDefinition
  | {
      /** 在通道注册表中唯一的名称 */
      channel: string;
      /** 决定通道由 mark 消费还是交付给 Node、Scope 或 Path */
      kind: typeof ChannelDefinitionKind.Mark;
      /** 结合数据上下文与图元绑定解析通道；无绑定时可返回 undefined */
      resolve: (
        ctx: ChannelDefinitionResolveContext,
        mark: IRPlotMark,
      ) => MarkChannelResolution<ChannelValue> | undefined;
    }
  | {
      /** 在通道注册表中唯一的名称 */
      channel: string;
      /** 决定通道由 mark 消费还是交付给 Node、Scope 或 Path */
      kind: typeof ChannelDefinitionKind.Node;
      /** 视觉值的输出种类与数值范围或符号候选 */
      output: ChannelOutputSpace;
      /** 该通道用于图例展示的视觉形式 */
      legend?: 'swatch' | 'ramp' | 'size' | 'symbol';
      /** 结合数据上下文与图元绑定解析通道；无绑定时可返回 undefined */
      resolve: (
        ctx: NodeChannelDefinitionResolveContext,
        mark: IRPlotMark,
      ) => ChannelResolution<ChannelValue> | undefined;
      /** 把已解析的视觉值写入对应 Core 宿主的已有属性 */
      deliver: (node: IRNode, value: never, context: NodeChannelDeliveryContext) => void;
    }
  | {
      /** 在通道注册表中唯一的名称 */
      channel: string;
      /** 决定通道由 mark 消费还是交付给 Node、Scope 或 Path */
      kind: typeof ChannelDefinitionKind.Scope;
      /** 视觉值的输出种类与数值范围或符号候选 */
      output: ChannelOutputSpace;
      /** 该通道用于图例展示的视觉形式 */
      legend?: 'swatch' | 'ramp' | 'size' | 'symbol';
      /** 结合数据上下文与图元绑定解析通道；无绑定时可返回 undefined */
      resolve: (
        ctx: ScopeChannelDefinitionResolveContext,
        mark: IRPlotMark,
      ) => ScopeChannelResolution<ChannelValue> | undefined;
      /** 把已解析的视觉值写入对应 Core 宿主的已有属性 */
      deliver: (scope: IRScope, value: never, context: ScopeChannelDeliveryContext) => void;
    }
  | {
      /** 在通道注册表中唯一的名称 */
      channel: string;
      /** 决定通道由 mark 消费还是交付给 Node、Scope 或 Path */
      kind: typeof ChannelDefinitionKind.Path;
      /** 视觉值的输出种类与数值范围或符号候选 */
      output: ChannelOutputSpace;
      /** 该通道用于图例展示的视觉形式 */
      legend?: 'swatch' | 'ramp' | 'size' | 'symbol';
      /** 结合数据上下文与图元绑定解析通道；无绑定时可返回 undefined */
      resolve: (
        ctx: PathChannelDefinitionResolveContext,
        mark: IRPlotMark,
      ) => ChannelResolution<ChannelValue> | undefined;
      /** 把已解析的视觉值写入对应 Core 宿主的已有属性 */
      deliver: (path: IRPath, value: never, context: PathChannelDeliveryContext) => void;
    };

/**
 * 定义标签字段通道，复用统一通道注册、解析与投递链路
 * @param definition 标签通道定义；`kind` 可省略，返回时固定为 `ChannelDefinitionKind.Label`
 * @returns 补充种类判别后的标签通道定义对象
 */
export const defineLabelChannel = (
  definition: WithOptionalProperties<LabelChannelDefinition, 'kind'>,
): LabelChannelDefinition => ({ ...definition, kind: ChannelDefinitionKind.Label });
