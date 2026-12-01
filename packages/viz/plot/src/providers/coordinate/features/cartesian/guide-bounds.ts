import type { IRChild, IRNode, IRScope } from '@retikz/core';
import type { BoundsInsets } from '@retikz/math';

import type { LoweredGuide } from '../../../../contract';
import type { PlotLabelMeasure } from '../../../../shared';

/** guide 文本节点在 Plot allocation 坐标中的测量边界 */
type TextNodeBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

/** 将 TextBlock 投影为与 guide 标签布局一致的测量字符串 */
const textBlockMeasureText = (text: IRNode['text']): string => {
  if (text === undefined) return '';
  if (typeof text === 'string') return text;

  return text
    .map(line => {
      if (typeof line === 'string') return line;
      if ('text' in line) return line.text;
      return line.segments.map(segment => ('text' in segment ? segment.text : segment.tex)).join('');
    })
    .join('\n');
};

/** 测量已经完成旋转与端点对齐的 guide 文本节点视觉边界 */
const textNodeBoundsOf = (
  node: IRNode,
  fallbackFontSize: number,
  measure: PlotLabelMeasure,
): TextNodeBounds | undefined => {
  if (node.text === undefined || !Array.isArray(node.position)) return undefined;

  const [x, y] = node.position;
  if (typeof x !== 'number' || typeof y !== 'number') return undefined;

  const authoredFontSize = node.style?.font?.size;
  const fontSize = typeof authoredFontSize === 'number' ? authoredFontSize : fallbackFontSize;
  const { width, height } = measure(node, fontSize);
  const localMinX = node.layout?.textAlign === 'start' ? 0 : node.layout?.textAlign === 'end' ? -width : -width / 2;
  const localMaxX = node.layout?.textAlign === 'start' ? width : node.layout?.textAlign === 'end' ? 0 : width / 2;
  const localMinY = -height / 2;
  const localMaxY = height / 2;
  const radians = ((node.rotate ?? 0) * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const corners = [
    [localMinX, localMinY],
    [localMinX, localMaxY],
    [localMaxX, localMinY],
    [localMaxX, localMaxY],
  ].map(([localX, localY]) => [x + localX * cos - localY * sin, y + localX * sin + localY * cos]);

  return {
    minX: Math.min(...corners.map(([cornerX]) => cornerX)),
    minY: Math.min(...corners.map(([, cornerY]) => cornerY)),
    maxX: Math.max(...corners.map(([cornerX]) => cornerX)),
    maxY: Math.max(...corners.map(([, cornerY]) => cornerY)),
  };
};

const isNodeChild = (child: IRChild): child is IRNode => child.type === 'node' && 'position' in child;

const isScopeChild = (child: IRChild): child is IRScope => child.type === 'scope' && 'children' in child;

/** 收集轴层中的文本节点；mark 与 grid 不参与坐标轴外延测量 */
const collectAxisTextNodes = (scope: IRScope): Array<IRNode> =>
  scope.children.flatMap(child => {
    if (isNodeChild(child)) return child.text === undefined ? [] : [child];
    if (isScopeChild(child)) return collectAxisTextNodes(child);
    return [];
  });

/** 计算最终可见 tick labels 相对 Plot allocation 四边的视觉溢出 */
export const guideOverflowOf = (
  guides: ReadonlyArray<LoweredGuide>,
  tickLabelsByGuide: ReadonlyArray<ReadonlySet<string>>,
  width: number,
  height: number,
  fontSize: number,
  measure: PlotLabelMeasure,
): BoundsInsets => {
  const bounds = guides.flatMap((guide, guideIndex) =>
    guide.axisLayer === null
      ? []
      : collectAxisTextNodes(guide.axisLayer)
          .filter(node => tickLabelsByGuide[guideIndex]?.has(textBlockMeasureText(node.text)) === true)
          .flatMap(node => {
            const nodeBounds = textNodeBoundsOf(node, fontSize, measure);
            return nodeBounds === undefined ? [] : [nodeBounds];
          }),
  );
  if (bounds.length === 0) return { top: 0, right: 0, bottom: 0, left: 0 };

  return {
    top: Math.max(0, -Math.min(...bounds.map(item => item.minY))),
    right: Math.max(0, Math.max(...bounds.map(item => item.maxX)) - width),
    bottom: Math.max(0, Math.max(...bounds.map(item => item.maxY)) - height),
    left: Math.max(0, -Math.min(...bounds.map(item => item.minX))),
  };
};

/** 合并 composition/decorations 与 guide 反馈的额外留白 */
export const addMarginReserve = (
  base: Partial<BoundsInsets> | undefined,
  extra: Partial<BoundsInsets> | undefined,
): BoundsInsets => ({
  top: (base?.top ?? 0) + (extra?.top ?? 0),
  right: (base?.right ?? 0) + (extra?.right ?? 0),
  bottom: (base?.bottom ?? 0) + (extra?.bottom ?? 0),
  left: (base?.left ?? 0) + (extra?.left ?? 0),
});
