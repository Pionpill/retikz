import type { PropertyPath } from '@retikz/foundation';
import type { ZodType } from 'zod';

import type {
  IRBoundaryLabel,
  IRPathBase,
  IRPathLabel,
  IRPosition,
  IRStep,
  PathPositionGeometry,
  PathPositionMode,
} from '../../schemas';
import type { PathCommand, PathPrimitiveAppearance, ScenePrimitive } from '../scene';
import type { TextBlockContent } from '../text';

/**
 * path 编译结果
 * @description path definition 把高层 path 形态编译成当前 Path 局部坐标系中的 Scene primitive，
 *   并返回同一坐标系内参与 bbox / transform 计算的关键点集合
 */
export type PathCompileResult = {
  /** 当前 Path 局部坐标系中的实际渲染输出 */
  primitives: Iterable<ScenePrimitive>;
  /** 当前 Path 局部坐标系中的 layout 与路径级 rotate / scale 几何依据 */
  boundsPoints: Iterable<IRPosition>;
};

/** 编译标准描边 */
export type StrokeEmitter = (path?: IRPathBase) => PathCompileResult | null;

/**
 * 路径扩展消费的确定态标签，位置与文本样式已完成解析
 * @template TLabel 原始路径标签类型，默认为 `IRPathLabel`
 */
export type PathDefinitionLabel<TLabel extends IRPathLabel = IRPathLabel> = Omit<
  TLabel,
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
  | 'textWrap'
  | 'textOverflow'
> & {
  /** 已解析字体、颜色和排版配置的共享文本块 */
  text: TextBlockContent;
  /** 归一化路径位置 */
  position: number;
  /** 已确定的比例解释方式 */
  positionMode: PathPositionMode;
  /** 继承合并后确定的定位几何 */
  positionGeometry: PathPositionGeometry;
  /** 路径相对放置方向 */
  side: NonNullable<IRPathLabel['side']>;
  /** 与路径的距离 */
  distance: number;
  /** 是否中断描边 */
  interrupt: boolean;
  /** 断口留白 */
  gap: number;
};

type PathDefinitionStep<TStep extends IRStep> = TStep extends unknown
  ? 'label' extends keyof TStep
    ? Omit<TStep, 'label'> & { label?: PathDefinitionLabel<Extract<NonNullable<TStep['label']>, IRPathLabel>> }
    : TStep
  : never;

/** 扩展回调的确定化配置，保留自定义字段；绘制外观通过 appearance 消费 */
type ProviderLabelOf<TLabel> =
  TLabel extends ReadonlyArray<infer TItem extends IRPathLabel> ? TItem : Extract<TLabel, IRPathLabel>;

/**
 * 路径扩展消费的规范化配置，保留 schema 子类型与联合分支的字段关联
 * @template TPath 经路径定义 schema 解析后的路径类型，默认为 `IRPathBase`
 */
export type PathDefinitionConfig<TPath extends IRPathBase = IRPathBase> = TPath extends unknown
  ? Omit<TPath, 'style' | 'children' | 'label'> & {
      /** 已确定步骤默认值和标签位置的路径 */
      children?: Array<PathDefinitionStep<NonNullable<TPath['children']>[number]>>;
      /** 已确定位置并统一为数组的宿主标签 */
      label?: [ProviderLabelOf<TPath['label']>] extends [never]
        ? never
        : Array<PathDefinitionLabel<ProviderLabelOf<TPath['label']>>>;
    }
  : never;

/** Path 可消费的宿主外观，不包含领域专属字段 */
export type CompiledPathAppearance = Readonly<
  {
    /** 宿主生效的主色，保留至选定的路径定义消费 */
    color?: string;
    /** 宿主声明了有效描边或描边宽度，供填充型扩展决定是否绘制轮廓 */
    strokeEnabled: boolean;
  } & PathPrimitiveAppearance
>;

/** Path 请求宿主标签编译时提供的已定位几何信息，不包含 Stroke 专属 interruption */
export type PathLabel = Omit<PathDefinitionLabel, 'interrupt' | 'gap'>;

/** Path 请求宿主标签编译时提供的已定位几何信息 */
export type InputPathLabel = Readonly<{
  /** 标签配置相对宿主的来源路径，用于诊断 */
  sourcePath: PropertyPath;
  /** 按请求顺序排列的宿主标签 */
  labels: ReadonlyArray<PathLabel>;
  /** 与标签逐项对应的几何采样点及切线 */
  samples: ReadonlyArray<
    Readonly<{
      /** 宿主局部坐标中的采样位置 */
      point: IRPosition;
      /** 宿主在采样点的切向量 */
      tangent: IRPosition;
      /** 已由路径定义计算的侧向距离，省略时使用标签 distance */
      sideOffset?: number;
    }>
  >;
}>;

/** 由宿主几何确定边界基点的标签请求 */
export type InputPathBoundaryLabel = Readonly<{
  /** Kernel 共享标签配置 */
  label: IRBoundaryLabel;
  /** 宿主局部坐标中的边界支撑点 */
  point: IRPosition;
  /** 单位外向向量 */
  outward: IRPosition;
  /** 相对宿主的字段路径，用于失败诊断 */
  sourcePath: PropertyPath;
}>;

/**
 * path 编译上下文
 * @description 自定义路径可以完全接管输出，也可以调用回调复用标准描边逻辑
 * @template TPath 经当前路径定义的 schema 解析后的路径类型，决定 path 字段的结构；默认使用 IRPathBase
 */
export type PathDefinitionCompileContext<TPath extends IRPathBase = IRPathBase> = {
  /** 经 schema、继承及默认值解析后的配置，不保留 Source 简写 */
  path: PathDefinitionConfig<TPath>;
  /** 物化选定 steps，不应用 marker、dash、fill 或 custom path geometry */
  materializePath: (input?: Readonly<{ children?: ReadonlyArray<IRStep> }>) => ReadonlyArray<PathCommand>;
  /**
   * 复用 core 标准描边编译逻辑；不传 path 时使用当前 `path`
   */
  emitStroke: StrokeEmitter;
  /** 合并宿主标签默认配置，供路径定义在采样前确定标签位置 */
  resolveHostLabel: (label: IRPathLabel) => PathDefinitionLabel;
  /** 编译共享宿主标签，并支持路径定义提供侧向距离 */
  emitHostLabels: (input: InputPathLabel) => ReadonlyArray<ScenePrimitive>;
  /** 通过 Kernel 共享布局编译已定位的边界标签 */
  emitBoundaryLabels: (input: ReadonlyArray<InputPathBoundaryLabel>) => ReadonlyArray<ScenePrimitive>;
  /**
   * 包装自定义几何的完整输出，汇总宿主标签边界并应用 Path rotate / scale 与元数据
   * @description 在全部标签发射后调用一次并直接返回；emitStroke 的结果已包装，不应再次调用
   */
  wrapOutput: (output: PathCompileResult) => PathCompileResult;
  /** 已解析的渲染无关宿主外观 */
  appearance: CompiledPathAppearance;
  /** 与本次编译一致的精度取整函数 */
  round: (value: number) => number;
};

/**
 * 可注册路径定义的解析与编译契约
 * @template TPath 完整路径 schema 的解析结果类型，决定编译上下文中 `path` 字段结构，默认为 `IRPathBase`
 */
export type PathDefinition<TPath extends IRPathBase = IRPathBase> = {
  /** 非空路径注册名称 */
  name: string;
  /** 该路径的完整输入 schema */
  schema: ZodType<TPath>;
  /** 将路径编译为场景图元；返回 `null` 表示不产生输出 */
  compile: (context: PathDefinitionCompileContext<TPath>) => PathCompileResult | null;
};

/** 注册表中擦除路径声明泛型后的路径定义 */
export type AnyPathDefinition = Readonly<{
  /** 非空路径注册名称 */
  name: string;
  /** 该路径的完整输入 schema */
  schema: ZodType;
  /** 仅在恢复具体定义类型后调用的编译入口 */
  compile: (context: never) => PathCompileResult | null;
}>;

/**
 * 定义路径并保留 schema 与编译上下文的类型关联
 * @template TPath 经 schema 解析后的路径配置类型，默认为 `IRPathBase`
 * @param definition 路径名称、schema 与编译回调
 * @returns 原样返回路径定义
 */
export const definePath = <TPath extends IRPathBase = IRPathBase>(
  definition: PathDefinition<TPath>,
): PathDefinition<TPath> => definition;
