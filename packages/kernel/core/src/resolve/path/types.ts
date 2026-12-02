import type { PropertyPath, JsonObject } from '@retikz/foundation';

import type { AnyPathDefinition, ArrowDefinition, MarkDefinition, PatternDefinition } from '../../contract';
import type { ProviderRegistry } from '../../providers';
import type {
  CanonicalDropShadow,
  IRArrowStyle,
  IRMarkStyle,
  IRPaint,
  IRPathBase,
  IRPathLabel,
  IRPathMark,
  IRPathStyle,
  IRPosition,
  IRStep,
} from '../../schemas';
import type { ThemeMode } from '../../shared';
import type { InputPaintResolution } from '../resource';
import type { GraphicOpacityResolution, MergedScopeDefaults } from '../style';
import type { LabelTextColorSource, CanonicalTextBlock } from '../text';

/** 已解析文字主色与行内片段颜色的路径标签 */
export type PathLabelColorSource = Omit<IRPathLabel, 'textColor' | 'text'> & {
  /** 已确定的标签文字主色 */
  textColor?: string;
  /** 已解析行级与片段颜色的标签正文 */
  text: LabelTextColorSource;
};

/** 标签的几何配置，不含文本和视觉外观 */
export type PathLabelGeometryOptions = Omit<IRPathLabel, 'text' | 'textColor' | 'font' | 'opacity'>;

/** 已补齐默认值的标签位置与断线配置 */
export type CanonicalPathLabelPlacement = Omit<
  PathLabelGeometryOptions,
  'position' | 'side' | 'distance' | 'interrupt' | 'gap'
> & {
  /** 路径上的归一化位置 */
  position: number;
  /** 已确定的比例解释方式 */
  positionMode: NonNullable<IRPathLabel['positionMode']>;
  /** 继承合并后确定的定位几何 */
  positionGeometry: NonNullable<IRPathLabel['positionGeometry']>;
  /** 相对宿主的方向 */
  side: NonNullable<IRPathLabel['side']> | 'center';
  /** 相对宿主的距离 */
  distance: number;
  /** 是否中断宿主描边 */
  interrupt: boolean;
  /** 断口留白 */
  gap: number;
};

/** 展开位置、方向与距离默认值后的路径标签 */
export type CanonicalPathLabel = Omit<
  PathLabelColorSource,
  | 'position'
  | 'side'
  | 'distance'
  | 'interrupt'
  | 'gap'
  | 'text'
  | 'font'
  | 'textColor'
  | 'textAlign'
  | 'lineHeight'
  | 'maxTextWidth'
> & {
  /** 已确定的共享文本块 */
  text: CanonicalTextBlock;
  /** 路径上的归一化位置 */
  position: number;
  /** 已确定的比例解释方式 */
  positionMode: NonNullable<IRPathLabel['positionMode']>;
  /** 继承合并后确定的定位几何 */
  positionGeometry: NonNullable<IRPathLabel['positionGeometry']>;
  /** 相对宿主线段的方向 */
  side: NonNullable<IRPathLabel['side']> | 'center';
  /** 相对宿主线的偏移距离 */
  distance: number;
  /** 是否在兼容的宿主描边上产生断口 */
  interrupt: boolean;
  /** 断口相对标签视觉边界每侧的额外留白 */
  gap: number;
};

type WithStepLabelColors<TStep extends IRStep> = TStep extends unknown
  ? 'label' extends keyof TStep
    ? Omit<TStep, 'label'> & { label?: PathLabelColorSource }
    : TStep
  : never;

/** 已解析标签数值颜色的路径步骤 */
export type StepColorSource = WithStepLabelColors<IRStep>;

/** 已解析上下文颜色的标记外观 */
export type MarkColorSource = Omit<IRMarkStyle, 'color' | 'fill' | 'stroke'> & {
  /** 已确定的标记主色 */
  color?: string;
  /** 已确定的标记填充 */
  fill?: string | IRPaint;
  /** 已解析的描边 */
  stroke?: string | IRPaint;
};

/** 已解析路径、标签、箭头和标记数值颜色的路径输入 */
export type PathColorSource = Omit<IRPathBase, 'style' | 'children' | 'label' | 'marks' | 'arrow'> & {
  /** 已确定上下文颜色的路径样式 */
  style?: Omit<IRPathStyle, 'fill' | 'stroke'> & {
    /** 已确定的路径填充 */
    fill?: string | IRPaint;
    /** 已确定的路径描边 */
    stroke?: string | IRPaint;
  };
  /** 已解析步骤标签颜色的路径步骤 */
  children?: Array<StepColorSource>;
  /** 已确定的宿主标签 */
  label?: PathLabelColorSource | Array<PathLabelColorSource>;
  /** 已解析的端点箭头 */
  arrow?: {
    /** 起点箭头的颜色与端点重叠配置 */
    start?: MarkColorSource & { endpointOverlap?: number };
    /** 终点箭头的颜色与端点重叠配置 */
    end?: MarkColorSource & { endpointOverlap?: number };
  };
  /** 已解析颜色并保留位置、旋转配置的沿线标记 */
  marks?: Array<MarkColorSource & Pick<IRPathMark, 'pos' | 'rotate' | 'positionMode' | 'positionGeometry'>>;
};

type WithCanonicalStepLabel<TStep extends StepColorSource> = TStep extends unknown
  ? 'label' extends keyof TStep
    ? Omit<TStep, 'label'> & { label?: CanonicalPathLabel }
    : TStep
  : never;

type CompleteCanonicalStep<TStep extends StepColorSource> = TStep extends {
  kind: 'fold';
}
  ? TStep extends { via: '-|-' | '|-|' }
    ? Omit<WithCanonicalStepLabel<TStep>, 'fraction'> & { fraction: number }
    : WithCanonicalStepLabel<TStep>
  : TStep extends { kind: 'smooth' }
    ? Omit<WithCanonicalStepLabel<TStep>, 'tension'> & { tension: number }
    : TStep extends { kind: 'bend' }
      ? Omit<WithCanonicalStepLabel<TStep>, 'bendDirection' | 'bendAngle'> & {
          bendDirection: NonNullable<TStep['bendDirection']>;
          bendAngle: number;
        }
      : TStep extends { kind: 'circlePath' | 'ellipsePath' }
        ? Omit<WithCanonicalStepLabel<TStep>, 'closed'> & { closed: NonNullable<TStep['closed']> }
        : WithCanonicalStepLabel<TStep>;

/** 已补齐路径步骤及其标签静态默认值的结果 */
export type CanonicalPathStep = CompleteCanonicalStep<StepColorSource>;

/** 已补齐静态默认值并解析绘制资源的待编译路径 */
export type CanonicalPath = Omit<
  Omit<PathColorSource, 'style'> & NonNullable<PathColorSource['style']>,
  'children' | 'label' | 'marks' | 'shadow' | 'fill' | 'stroke' | 'strokeWidth' | 'opacity'
> &
  Required<GraphicOpacityResolution> &
  Required<
    Pick<
      NonNullable<PathColorSource['style']>,
      'fillRule' | 'dashPattern' | 'dashOffset' | 'lineCap' | 'lineJoin' | 'blendMode'
    >
  > & {
    /** 是否存在宿主描边意图，补默认线宽前确定 */
    strokeEnabled: boolean;
    /** 已确定的路径种类 */
    kind: string;
    /** 已补齐缺省值的描边宽度 */
    strokeWidth: number;
    /** 已解析的路径填充输入 */
    fill?: InputPaintResolution;
    /** 已解析的路径描边输入 */
    stroke?: InputPaintResolution;
    /** 完整路径步骤 */
    children?: Array<CanonicalPathStep>;
    /** 统一为数组的宿主标签 */
    label?: Array<CanonicalPathLabel>;
    /** 已确定定位模式和几何的沿线标记 */
    marks?: Array<
      NonNullable<PathColorSource['marks']>[number] & Required<Pick<IRPathMark, 'positionMode' | 'positionGeometry'>>
    >;
    /** 已展开预设并补齐颜色的阴影 */
    shadow?: CanonicalDropShadow;
  };

/** 路径定义及其 schema 解析后的完整路径输入 */
export type PathDefinitionResolution = Readonly<{
  /** 当前路径种类，对应路径定义的注册名称 */
  kind: string;
  /** 与当前路径匹配的路径定义 */
  definition: AnyPathDefinition;
  /** 经过定义的完整 schema 解析、尚未展开为 CanonicalPath 的路径 */
  path: IRPathBase;
}>;

/** 已补齐默认值并解析绘制资源的标记属性 */
type CanonicalMark = Readonly<
  GraphicOpacityResolution &
    Pick<IRMarkStyle, 'fillRule' | 'blendMode'> & {
      shadow?: CanonicalDropShadow;
      /** 标记定义消费的完整实例参数 */
      params: JsonObject;
      /** 箭头或标记定义的注册名称 */
      shape: string;
      /** 对有效长度与宽度共同应用的比例系数 */
      scale: number;
      /** 应用 scale 前的长度参数 */
      length: number;
      /** 应用 scale 前的宽度参数 */
      width: number;
      /** 标记的有效填充，空心定义缺省不填充 */
      fill?: InputPaintResolution;
      /** 已解析的描边 */
      stroke?: InputPaintResolution;
      /** 显式虚线序列 */
      dashPattern?: IRMarkStyle['dashPattern'];
      /** 虚线相位偏移 */
      dashOffset?: number;
      /** 描边端帽 */
      lineCap?: IRMarkStyle['lineCap'];
      /** 描边连接形状 */
      lineJoin?: IRMarkStyle['lineJoin'];
      /** 空心标记在定义基准坐标中的描边宽度 */
      strokeWidth: number;
    }
>;

/** 箭头放置、边界补偿与路径收缩所需的几何参数 */
export type CanonicalPathArrowGeometry = Readonly<{
  /** 箭头定义采用的几何基准尺寸 */
  baseSize: number;
  /** 箭头尖端在定义基准坐标中的 x */
  tipX: number;
  /** 计入外缘补偿后的视觉后缘 x，使用定义的基准坐标 */
  visualBackX: number;
  /** 计入空心描边补偿的路径接触点 x */
  contactX: number;
  /** 箭头长度参数乘 scale 后的有效长度 */
  resolvedLength: number;
  /** 箭头宽度参数乘 scale 后的有效宽度 */
  resolvedWidth: number;
  /** 为避开箭头外缘所需的边界内缩量，尚未乘宿主线宽 */
  boundaryOuterInset: number;
  /** 路径端点向内收缩的距离，已含接触重叠补偿且尚未乘宿主线宽 */
  shrink: number;
}>;

/** 已绑定定义并确定外观与几何参数的端点箭头 */
export type CanonicalPathArrow = Readonly<{
  /** 当前箭头匹配的形状定义 */
  definition: ArrowDefinition;
  /** 完成默认值与颜色解析的视觉属性 */
  mark: CanonicalMark;
  /** 用于端点放置和路径收缩的几何参数 */
  geometry: CanonicalPathArrowGeometry;
}>;

/** 路径解析所需的作用域配置、目标查询与扩展定义 */
export type PathResolveContext = Readonly<{
  /** 字体预设和相对单位的根字号 */
  rootFontSize: number;
  /** 是否启用公式简写 */
  gatingOn: boolean;
  /** 文本解析诊断出口 */
  warn?: (code: string, message: string) => void;
  /** 当前作用域的默认配置，省略时不执行作用域样式合并 */
  scopeDefaults?: MergedScopeDefaults;
  /** 当前路径使用的主题明暗模式 */
  mode: ThemeMode;
  /** 路径定义能力注册表 */
  pathRegistry: ProviderRegistry<AnyPathDefinition>;
  /** 箭头能力注册表 */
  arrowRegistry: ProviderRegistry<ArrowDefinition>;
  /** 普通标记注册表 */
  markRegistry?: ProviderRegistry<MarkDefinition>;
  /** 图案填充能力注册表 */
  patternRegistry: ProviderRegistry<PatternDefinition>;
  /** 填充资源尺寸的数值舍入函数 */
  round: (value: number) => number;
  /** 当前路径的 IR 路径，用于扩展参数校验错误定位，缺省为 path */
  irPath?: PropertyPath;
}>;

/** 标记的有效尺寸与定义坐标系中的定位锚点 */
type CanonicalPathMarkGeometry = Readonly<{
  /** 定义采用的基准尺寸 */
  baseSize: number;
  /** 长度乘 scale 后的有效值 */
  resolvedLength: number;
  /** 宽度乘 scale 后的有效值 */
  resolvedWidth: number;
  /** 标记的定位锚点，使用定义的基准坐标 */
  anchor: IRPosition;
}>;

/** 标记的已解析定义、样式与放置几何 */
export type CanonicalPathMark = Readonly<{
  /** 已绑定的形状定义 */
  definition: MarkDefinition;
  /** 有效绘制样式 */
  mark: CanonicalMark;
  /** 局部尺寸和锚点 */
  geometry: CanonicalPathMarkGeometry;
}>;

/** 标准描边使用的端点和沿线装饰定义 */
type StrokeProviderBindings = Readonly<{
  /** 以路径端点箭头声明对象为键的解析结果 */
  arrows: ReadonlyMap<IRArrowStyle, CanonicalPathArrow>;
  /** 以沿线标记声明对象为键的解析结果 */
  marks: ReadonlyMap<IRPathMark, CanonicalPathMark>;
}>;

/** 路径输入经样式解析、定义绑定与默认值补全后的结果 */
export type PathResolution = Readonly<{
  /** 内置描边已选用的箭头与标记绑定；自定义定义仅在请求描边能力时解析 */
  stroke?: StrokeProviderBindings;
  /** 当前路径的 IR 路径，用于扩展定义与输出的错误定位 */
  irPath: PropertyPath;
  /** 已补齐默认值并解析绘制资源、供后续编译使用的路径 */
  canon: CanonicalPath;
  /** 与当前路径匹配的定义 */
  definition: AnyPathDefinition;
}>;

/** 补齐端点箭头与沿线标记定义后，供 Stroke 编译使用的路径结果 */
export type StrokePathResolution = PathResolution & Readonly<{ stroke: StrokeProviderBindings }>;
