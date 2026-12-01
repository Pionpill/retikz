import type { ClipDefinition, PatternDefinition, CanonicalPatternLineStyle } from '../../contract';
import type { IRClip, IRPaint, IRPatternPaint } from '../../schemas';
import type { ThemeMode } from '../../shared';

type PatternLineResolution = Omit<CanonicalPatternLineStyle, 'stroke'> & { stroke?: InputPaintResolution };

/** 图案的基础线型及各方向、周期的线型解析结果 */
export type PatternStyleResolution = Readonly<{
  /** 顶层基础线型 */
  base: PatternLineResolution;
  /** 水平线继承基础线型后的样式 */
  horizontalStyle?: PatternLineResolution;
  /** 垂直线继承基础线型后的样式 */
  verticalStyle?: PatternLineResolution;
  /** 按周期索引补齐的线型序列 */
  lineStyleCycle?: { period: number; styles: ReadonlyArray<PatternLineResolution> };
}>;

/** 已绑定图案定义并确定尺寸、线型的图案 */
export type PatternResolution = Readonly<{
  /** 已绑定的图案定义 */
  definition: PatternDefinition;
  /** 数值颜色权重的解析模式，区分同一声明在不同主题下的结果 */
  mode: ThemeMode;
  /** 依次取显式值、定义默认值或内置默认值，再舍入后的基础尺寸 */
  size: number;
  /** 已完成继承与虚线简写展开的线型 */
  style: PatternStyleResolution;
  fill?: InputPaintResolution;
}>;

/** 供编译阶段生成绘制资源的解析结果 */
export type PaintResolution = Readonly<
  | {
      /** 标识这是绘制资源解析结果 */
      kind: 'paint';
      /** 原始绘制配置 */
      spec: Exclude<IRPaint, { kind: 'pattern' }>;
    }
  | {
      /** 内部绘制资源分类 */
      kind: 'paint';
      /** 原始图案声明 */
      spec: IRPatternPaint;
      /** 图案定义、尺寸和线型的解析结果 */
      pattern: PatternResolution;
    }
>;

/** 解析后的颜色字符串或绘制资源输入 */
export type InputPaintResolution = string | PaintResolution;

/** 已绑定裁剪定义并通过其 schema 解析的裁剪配置 */
export type ClipResolution = Readonly<{
  /** 原始裁剪配置 */
  spec: IRClip;
  /** 已绑定的裁剪定义 */
  definition: ClipDefinition;
  /** 裁剪定义的 schema 解析后的完整配置 */
  params: IRClip;
  /** 使用同一注册表解析嵌套裁剪配置 */
  resolve: (clip: IRClip) => ClipResolution;
}>;
