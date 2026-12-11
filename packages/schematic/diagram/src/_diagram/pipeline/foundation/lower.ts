import type { IRChild, IRNode, IRScope } from '@retikz/core';
import { Side } from '@retikz/core';
import type { IRFlexLayoutItem } from '@retikz/layout';
import { createFlexLayout, FlexLayoutDirection, LayoutAlignment } from '@retikz/layout';
import type { IRSurface } from '@retikz/standard/presentation';
import { createSurface } from '@retikz/standard/presentation';

import type { DiagramFoundationResolution } from '../../resolve';
import type { CanonicalDiagramTextAppearance } from '../../resolve/theme';
import { resolveDiagramPresentationTextAppearance } from '../../resolve/theme';
import type { IRDiagramPresentationText } from '../../schemas';

const flexItem = (key: string, child: IRChild, alignSelf?: LayoutAlignment): IRFlexLayoutItem => ({
  kind: 'flex',
  key,
  child,
  margin: 0,
  basis: 'content',
  grow: 0,
  shrink: 1,
  ...(alignSelf === undefined ? {} : { alignSelf }),
});

/** 创建仅绘制文本的无边框 Core Node，用于渲染图示标题或说明 */
const createDiagramPresentationTextNode = (
  text: IRDiagramPresentationText,
  appearance: CanonicalDiagramTextAppearance,
): IRNode => ({
  type: 'node',
  position: [0, 0],
  shape: 'rectangle',
  scale: 1,
  rotate: 0,
  text: text.text,
  style: {
    fill: 'none',
    stroke: 'none',
    strokeWidth: 0,
    textColor: appearance.textColor,
    font: appearance.font,
    opacity: appearance.opacity,
  },
  layout: {
    padding: 0,
    margin: 0,
    minimumSize: 0,
    textAlign: appearance.textAlign,
    lineHeight: appearance.lineHeight,
    ...(appearance.maxTextWidth === undefined ? {} : { maxTextWidth: appearance.maxTextWidth }),
  },
});

/** 组装标题与说明区域，并通过 `defaults.reset` 隔离外层 Node 默认样式 */
const headingContent = (resolution: DiagramFoundationResolution): IRScope | undefined => {
  const title = resolution.presentation?.title;
  const description = resolution.presentation?.description;

  let child: IRChild;
  if (title === undefined) {
    if (description === undefined) return undefined;

    child = createDiagramPresentationTextNode(
      description,
      resolveDiagramPresentationTextAppearance(description, resolution.presentationAppearance.description),
    );
  } else if (description === undefined) {
    child = createDiagramPresentationTextNode(
      title,
      resolveDiagramPresentationTextAppearance(title, resolution.presentationAppearance.title),
    );
  } else {
    const titleNode = createDiagramPresentationTextNode(
      title,
      resolveDiagramPresentationTextAppearance(title, resolution.presentationAppearance.title),
    );
    const descriptionNode = createDiagramPresentationTextNode(
      description,
      resolveDiagramPresentationTextAppearance(description, resolution.presentationAppearance.description),
    );
    child = createFlexLayout({
      direction: FlexLayoutDirection.Column,
      gap: resolution.frame.titleDescriptionGap,
      alignItems: LayoutAlignment.Stretch,
      children: [flexItem('title', titleNode), flexItem('description', descriptionNode)],
    });
  }

  return {
    type: 'scope',
    children: [child],
    defaults: { reset: ['node'] },
  };
};

/** 按 `legendPosition` 与 `legendAlign` 组合主绘图区与可选图例 */
const mainContent = (resolution: DiagramFoundationResolution, drawingChild: IRChild): IRChild => {
  const legend = resolution.presentation?.legend;
  if (legend === undefined) return drawingChild;

  const side = resolution.frame.legendPosition;
  const direction = side === Side.Top || side === Side.Bottom ? FlexLayoutDirection.Column : FlexLayoutDirection.Row;
  const legendItem = flexItem('legend', legend, resolution.frame.legendAlign);
  const drawingItem = flexItem('drawing', drawingChild, LayoutAlignment.Stretch);
  const legendFirst = side === Side.Top || side === Side.Left;

  return createFlexLayout({
    direction,
    gap: resolution.frame.drawingLegendGap,
    alignItems: LayoutAlignment.Stretch,
    children: legendFirst ? [legendItem, drawingItem] : [drawingItem, legendItem],
  });
};

/**
 * 将已解析的 Diagram 外框、标题区、图例与主绘图区组合下沉为单个 Standard `Surface`
 *
 * @param resolution 已解析的 Diagram 外框与展示区配置
 * @param drawingChild 具体图类型生成的主绘图区子元素
 * @returns 完整的 Diagram 外框 `IRSurface`
 */
export const lowerDiagramFoundation = (resolution: DiagramFoundationResolution, drawingChild: IRChild): IRSurface => {
  const heading = headingContent(resolution);
  const main = mainContent(resolution, drawingChild);
  const child =
    heading === undefined
      ? main
      : createFlexLayout({
          direction: FlexLayoutDirection.Column,
          gap: resolution.frame.headingMainGap,
          alignItems: LayoutAlignment.Stretch,
          children: [flexItem('heading', heading), flexItem('main', main)],
        });

  return createSurface({
    namespace: 'standard',
    type: 'surface',
    child,
    padding: resolution.frame.padding,
    overflow: resolution.frame.overflow,
    cornerRadius: resolution.frame.cornerRadius,
    ...(resolution.frame.background === undefined ? {} : { background: resolution.frame.background }),
    ...(resolution.frame.border === undefined ? {} : { border: resolution.frame.border }),
  });
};
