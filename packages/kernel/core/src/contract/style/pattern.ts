import { RetikzCoreError, RetikzCoreErrorCode } from '../../error';
import type { PathLineCap, PathLineJoin, StrokeDashPattern } from '../../schemas';
import type { PathPrimitive, ScenePrimitive } from '../scene';

/** Pattern definition 消费的已解析线条样式 */
export type CanonicalPatternLineStyle = Pick<
  PathPrimitive,
  'stroke' | 'strokeOpacity' | 'opacity' | 'shadow' | 'blendMode'
> & {
  /** motif 描边颜色 */
  color: string;
  /** motif 描边宽度 */
  strokeWidth?: number;
  /** 已解析的描边 dash pattern */
  dashPattern?: StrokeDashPattern;
  /** 描边 dash offset */
  dashOffset?: number;
  /** 描边端点线帽 */
  lineCap?: PathLineCap;
  /** 描边拐角连接 */
  lineJoin?: PathLineJoin;
};

/** Pattern definition 消费的完整线条样式周期 */
export type CanonicalPatternLineStyleCycle = {
  /** 一个周期包含的相邻线条数量 */
  period: number;
  /** 按零基 index 展开的完整样式数组 */
  styles: ReadonlyArray<CanonicalPatternLineStyle>;
};

/**
 * 填充图案生成图元时的运行时上下文
 * @description 提供基础尺寸、基础样式、可选方向/周期样式与精度取整函数，供图案定义生成单元（tile）内的重复图元
 */
export type PatternEmitContext = Pick<
  PathPrimitive,
  'stroke' | 'fill' | 'fillRule' | 'opacity' | 'fillOpacity' | 'strokeOpacity' | 'shadow' | 'blendMode'
> & {
  /** 解析后的基础尺寸或间距（绘图坐标单位）；最终单元周期可由 `PatternEmitResult.tileSize` 覆盖 */
  size: number;
  /** 图案主色（CSS 颜色字符串，默认 `'currentColor'`） */
  color: string;
  /** 单元背景填充色（CSS 颜色字符串）；省略时背景透明 */
  background?: string;
  /**
   * 图案线条描边宽度，与圆点半径相互独立
   * @description 仅当用户在 `pattern.strokeWidth` 显式指定时存在；省略时由各图案自行决定默认值
   */
  strokeWidth?: number;
  /** 圆点半径，不参与线型覆盖 */
  radius?: number;
  /** 已解析的描边虚线模式（已按显式值与 `dashed`/`dotted` 预设优先级合并） */
  dashPattern?: StrokeDashPattern;
  /** 描边虚线起始偏移 */
  dashOffset?: number;
  /** 描边端帽形状 */
  lineCap?: PathLineCap;
  /** 描边拐角连接形状 */
  lineJoin?: PathLineJoin;
  /** 已继承基础字段并解析预设的横向线条样式 */
  horizontalStyle?: CanonicalPatternLineStyle;
  /** 已继承基础字段并解析预设的纵向线条样式 */
  verticalStyle?: CanonicalPatternLineStyle;
  /** 已按索引展开并解析继承关系的线条样式周期 */
  lineStyleCycle?: CanonicalPatternLineStyleCycle;
  /** 与当前编译共享的精度取整函数 */
  round: (n: number) => number;
};

/**
 * 填充图案的扩展单元输出
 * @description 用于实际重复周期不同于 `context.size` 的图案（如多线周期）；编译器会校验并写入最终场景单元
 */
export type PatternEmitResult = {
  /** 最终重复单元周期（绘图坐标单位），必须为有限正数 */
  tileSize: number;
  /** 局部单元坐标系内的重复图元 */
  motif: Iterable<ScenePrimitive>;
};

/** 图案定义可返回默认周期的图元集合，或显式指定重复周期的 `PatternEmitResult` */
export type PatternEmitOutput = Iterable<ScenePrimitive> | PatternEmitResult;

/**
 * 可注册的填充图案定义
 * @description 描述默认单元尺寸与局部重复图元生成逻辑；定义本身不进入 IR
 */
export type PatternDefinition = {
  /** 图案名称，由 IR 图案填充的 `shape` 字段引用 */
  name: string;
  /**
   * `pattern.size` 省略时的默认尺寸（绘图坐标单位），必须为有限正数；最终周期可由 `emit` 结果改写
   * @default 8
   */
  defaultSize?: number;
  /** 生成局部单元坐标系内的重复图元 */
  emit: (ctx: PatternEmitContext) => PatternEmitOutput;
};

/**
 * 校验默认尺寸并声明填充图案定义
 * @param def 填充图案名称、默认尺寸与绘制回调
 * @returns 原样返回图案定义
 * @throws 显式 `defaultSize` 不是有限正数时抛出 `RetikzCoreError`
 */
export const definePattern = (def: PatternDefinition): PatternDefinition => {
  if (def.defaultSize !== undefined && (!Number.isFinite(def.defaultSize) || def.defaultSize <= 0)) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.Contract,
      `Pattern '${def.name}' defaultSize must be a finite number greater than 0.`,
    );
  }

  return def;
};
