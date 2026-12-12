import type { IRBoxSpacing, Side, CanonicalTheme } from '@retikz/core';
import type { LayoutOverflow } from '@retikz/layout';
import type { IRSurface } from '@retikz/standard/presentation';

import type { DiagramThemeDefinition } from '../../contract';
import type { IRDiagramDefaults, IRDiagramFrame, IRDiagramPresentation } from '../../schemas';
import type { CanonicalDiagramTheme } from '../theme';

/** Diagram 共享外框与展示区解析所需的输入片段 */
export type DiagramFoundationSource = Readonly<{
  /** 图示标题、说明与显式图例内容 */
  presentation?: IRDiagramPresentation;
  /** 覆盖主题的外框样式、图例停靠位置与区域间距 */
  frame?: IRDiagramFrame;
  /** 当前图示实例声明的稀疏默认配置 */
  defaultDiagram?: IRDiagramDefaults;
}>;

/** 解析 Diagram 共享外框与展示区所需的上下文 */
export type DiagramFoundationResolveContext = Readonly<{
  /** 当前生效的完整 Core Theme */
  theme: CanonicalTheme;
  /** 按名称索引的 Diagram 主题定义注册表 */
  diagramThemeDefinitions: ReadonlyMap<string, DiagramThemeDefinition>;
}>;

/** 解析完成并补全默认值的完整 Diagram 外框配置 */
type CanonicalDiagramFrame = Readonly<{
  /** 图例相对主绘图区的停靠方位 */
  legendPosition: Side;
  /** 图例沿停靠边切线方向的对齐方式 */
  legendAlign: NonNullable<IRDiagramFrame['legendAlign']>;
  /** 标题与说明之间的间距，单位为用户单位 */
  titleDescriptionGap: number;
  /** 标题区与主绘图区之间的间距，单位为用户单位 */
  headingMainGap: number;
  /** 主绘图区与图例之间的间距，单位为用户单位 */
  drawingLegendGap: number;
  /** 外框边界与内部区域之间的内边距 */
  padding: number | IRBoxSpacing | undefined;
  /** 合并主题与显式覆盖后的外框背景 */
  background?: IRSurface['background'];
  /** 合并主题与显式覆盖后的外框边框 */
  border?: IRSurface['border'];
  /** 外框圆角半径 */
  cornerRadius: number;
  /** 内容超出外框时的溢出策略 */
  overflow: LayoutOverflow;
}>;

/** Diagram 共享外框与展示区下沉所需的完整解析结果 */
export type DiagramFoundationResolution = Readonly<{
  /** 待装配的标题、说明与显式图例内容 */
  presentation?: IRDiagramPresentation;
  /** 已补全默认值与主题覆盖的完整外框配置 */
  frame: CanonicalDiagramFrame;
  /** 标题与说明区域最终生效的文字外观 */
  presentationAppearance: CanonicalDiagramTheme['presentation'];
}>;
