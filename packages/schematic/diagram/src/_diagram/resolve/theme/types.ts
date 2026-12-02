import type { IRBoxSpacing, IRContextualColor, IRFont, NodeTextAlign } from '@retikz/core';
import type { IRSurface } from '@retikz/standard/presentation';

/** Diagram Theme 解析后的完整 Frame baseline */
export type CanonicalDiagramThemeFrame = Readonly<{
  /** 主题提供的外框内边距 */
  padding: number | IRBoxSpacing | undefined;
  /** 主题提供的标题与说明间距 */
  titleDescriptionGap: number;
  /** 主题提供的标题说明块与主体间距 */
  headingMainGap: number;
  /** 主题提供的绘图区与图例间距 */
  drawingLegendGap: number;
  /** 主题提供的外框圆角半径 */
  cornerRadius: number;
  /** 主题提供的外框背景绘制输入 */
  background?: IRSurface['background'];
  /** 主题提供的外框描边 */
  border?: IRSurface['border'];
}>;

/** Diagram Theme 解析后的完整 presentation 文本 baseline */
export type CanonicalDiagramTextAppearance = Readonly<{
  /** 文字使用的颜色 */
  textColor: IRContextualColor;
  /** 文字的整体透明度 */
  opacity: number;
  /** 文字排版使用的字体属性 */
  font: IRFont;
  /** 文字行在内容框中的水平对齐方式 */
  textAlign: NodeTextAlign;
  /** 文字排版使用的行高 */
  lineHeight: number;
  /** 文字排版的最大宽度约束 */
  maxTextWidth?: number;
}>;

/** 当前 Core Theme 下解析完成的 Diagram Theme */
export type CanonicalDiagramTheme = Readonly<{
  /** 用于补全外框输入的有效主题参数 */
  frame: CanonicalDiagramThemeFrame;
  /** 标题与说明各自的有效文字外观 */
  presentation: Readonly<{
    /** 标题区域使用的文字外观 */
    title: CanonicalDiagramTextAppearance;
    /** 说明区域使用的文字外观 */
    description: CanonicalDiagramTextAppearance;
  }>;
}>;
