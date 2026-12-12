import type { IRBoxSpacing, IRContextualColor, IRFont, NodeTextAlign } from '@retikz/core';
import type { IRSurface } from '@retikz/standard/presentation';

/** 经主题合并并补全默认值的 Diagram 外框基线配置 */
export type CanonicalDiagramThemeFrame = Readonly<{
  /** 外框默认内边距 */
  padding: number | IRBoxSpacing | undefined;
  /** 标题与说明之间的默认间距 */
  titleDescriptionGap: number;
  /** 标题区与主绘图区之间的默认间距 */
  headingMainGap: number;
  /** 主绘图区与图例之间的默认间距 */
  drawingLegendGap: number;
  /** 外框默认圆角半径 */
  cornerRadius: number;
  /** 外框默认背景 */
  background?: IRSurface['background'];
  /** 外框默认边框 */
  border?: IRSurface['border'];
}>;

/** 经主题合并并补全默认值的图示标题或说明文字外观 */
export type CanonicalDiagramTextAppearance = Readonly<{
  /** 文字颜色 */
  textColor: IRContextualColor;
  /** 文字整体不透明度 */
  opacity: number;
  /** 文字字体配置 */
  font: IRFont;
  /** 多行文本的水平对齐方式 */
  textAlign: NodeTextAlign;
  /** 文本行高 */
  lineHeight: number;
  /** 触发自动换行的最大文本宽度 */
  maxTextWidth?: number;
}>;

/** 当前 Core Theme 下解析完成的完整 Diagram 主题配置 */
export type CanonicalDiagramTheme = Readonly<{
  /** 外框基线配置 */
  frame: CanonicalDiagramThemeFrame;
  /** 标题与说明各自生效的文字外观 */
  presentation: Readonly<{
    /** 标题区域的文字外观 */
    title: CanonicalDiagramTextAppearance;
    /** 说明区域的文字外观 */
    description: CanonicalDiagramTextAppearance;
  }>;
}>;
