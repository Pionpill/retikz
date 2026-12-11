import { resolveBoxSpacing, Side } from '@retikz/core';
import { LayoutAlignment, LayoutOverflow } from '@retikz/layout';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import { resolveDiagramTheme } from '../theme';
import type { DiagramFoundationResolution, DiagramFoundationResolveContext, DiagramFoundationSource } from './types';

/**
 * 解析与具体图类型无关的 Diagram 外框与展示区配置，合并主题基线、实例默认配置与显式覆盖
 *
 * @param source 图示的 `presentation`、`frame` 与 `defaultDiagram` 片段
 * @param context 当前 Core Theme 与 Diagram 主题注册表
 * @returns 可供外框装配下沉的完整解析结果
 * @throws {RetikzDiagramError} 未声明 `presentation.legend` 却指定了图例停靠或间距字段时抛出 `DIAGRAM_RESOLVE_INVALID`
 */
export const resolveDiagramFoundation = (
  source: DiagramFoundationSource,
  context: DiagramFoundationResolveContext,
): DiagramFoundationResolution => {
  const explicitFrame = source.frame;
  if (
    source.presentation?.legend === undefined &&
    (explicitFrame?.legendPosition !== undefined ||
      explicitFrame?.legendAlign !== undefined ||
      explicitFrame?.drawingLegendGap !== undefined)
  ) {
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.ResolveInvalid,
      message: 'Diagram Frame Legend placement requires an explicit Presentation Legend.',
      details: {
        capability: 'diagram-foundation',
        reason: 'Legend position, alignment, and drawing gap are invalid without a Presentation Legend.',
      },
    });
  }

  const theme = resolveDiagramTheme(context.theme, context.diagramThemeDefinitions, source.defaultDiagram);
  const frame = {
    legendPosition: explicitFrame?.legendPosition ?? Side.Right,
    legendAlign: explicitFrame?.legendAlign ?? LayoutAlignment.Start,
    titleDescriptionGap: explicitFrame?.titleDescriptionGap ?? theme.frame.titleDescriptionGap,
    headingMainGap: explicitFrame?.headingMainGap ?? theme.frame.headingMainGap,
    drawingLegendGap: explicitFrame?.drawingLegendGap ?? theme.frame.drawingLegendGap,
    padding: explicitFrame?.padding === undefined ? theme.frame.padding : resolveBoxSpacing(explicitFrame.padding, 0),
    cornerRadius: explicitFrame?.cornerRadius ?? theme.frame.cornerRadius,
    overflow: explicitFrame?.overflow ?? LayoutOverflow.Visible,
    ...(explicitFrame?.background === undefined
      ? theme.frame.background === undefined
        ? {}
        : { background: theme.frame.background }
      : { background: explicitFrame.background }),
    ...(explicitFrame?.border === undefined
      ? theme.frame.border === undefined
        ? {}
        : { border: theme.frame.border }
      : { border: explicitFrame.border }),
  };

  return {
    ...(source.presentation === undefined ? {} : { presentation: source.presentation }),
    frame,
    presentationAppearance: theme.presentation,
  };
};
