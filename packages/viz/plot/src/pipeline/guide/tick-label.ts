import type { IRNode } from '@retikz/core';

import type { IRPlotAxisGuide } from '../../schemas';
import { AxisTickLabelHideStrategy, AxisTickLabelOverflow } from '../../schemas';
import type { PlotLabelMeasure } from '../../shared';

/** 角度转弧度，用于文字旋转与角向轴方向计算 */
export const DEG_TO_RAD = Math.PI / 180;

type AxisTickLabelsToken = Exclude<NonNullable<IRPlotAxisGuide['tickLabels']>, false>;

type AxisTickLabelLayoutToken = NonNullable<AxisTickLabelsToken['layout']>;

type AxisTickLabelLayoutObject = Exclude<AxisTickLabelLayoutToken, false>;

type TickLabelLayoutAxis = 'x' | 'y' | 'both';

type TickLabelLayoutMode = 'cartesian-x' | 'cartesian-y' | 'generic';

type TickLabelBox = {
  index: number;
  node: IRNode;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
};

type TickLabelLayoutOptions = {
  textMeasurer: PlotLabelMeasure;
  fontSize: number;
  mode: TickLabelLayoutMode;
  axis: TickLabelLayoutAxis;
  axisRange?: readonly [number, number];
  sideNormal?: readonly [number, number];
};

const axisTickLabelsTokenOf = (guide: IRPlotAxisGuide): AxisTickLabelsToken | undefined =>
  guide.tickLabels !== undefined && guide.tickLabels !== false ? guide.tickLabels : undefined;

/** 计算文本节点按指定角度旋转后的轴对齐包围盒尺寸 */
export const rotatedLabelSizeOf = (
  node: IRNode,
  fontSize: number,
  rotate: number,
  measure: PlotLabelMeasure,
): { width: number; height: number } => {
  const { width, height } = measure(node, fontSize);
  const radians = Math.abs(rotate) * DEG_TO_RAD;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));

  return { width: width * cos + height * sin, height: width * sin + height * cos };
};

/** 提取节点的二维数值坐标，非数值坐标时回退 `[0, 0]` */
export const nodePointOf = (node: IRNode): [number, number] => {
  const position = node.position;
  return Array.isArray(position) && typeof position[0] === 'number' && typeof position[1] === 'number'
    ? [position[0], position[1]]
    : [0, 0];
};

const tickLabelBoxOf = (
  node: IRNode,
  index: number,
  fontSize: number,
  rotate: number,
  measure: PlotLabelMeasure,
): TickLabelBox => {
  const [x, y] = nodePointOf(node);
  const size = rotatedLabelSizeOf(node, fontSize, rotate, measure);

  return {
    index,
    node,
    x0: x - size.width / 2,
    x1: x + size.width / 2,
    y0: y - size.height / 2,
    y1: y + size.height / 2,
  };
};

const tickLabelBoxesOf = (
  nodes: ReadonlyArray<IRNode>,
  fontSize: number,
  rotate: number,
  measure: PlotLabelMeasure,
): Array<TickLabelBox> => nodes.map((node, index) => tickLabelBoxOf(node, index, fontSize, rotate, measure));

const tickLabelBoxesOverlap = (
  a: TickLabelBox,
  b: TickLabelBox,
  axis: TickLabelLayoutAxis,
  separation: number,
): boolean => {
  const xOverlap = a.x0 - separation < b.x1 && a.x1 + separation > b.x0;
  const yOverlap = a.y0 - separation < b.y1 && a.y1 + separation > b.y0;
  if (axis === 'x') return xOverlap;
  if (axis === 'y') return yOverlap;

  return xOverlap && yOverlap;
};

const hasTickLabelOverlap = (boxes: ReadonlyArray<TickLabelBox>, axis: TickLabelLayoutAxis, separation = 0): boolean =>
  boxes.some((box, index) =>
    boxes.slice(0, index).some(previous => tickLabelBoxesOverlap(previous, box, axis, separation)),
  );

const sampleTickLabelBoxes = (
  boxes: ReadonlyArray<TickLabelBox>,
  sampleSize: number | undefined,
): Array<TickLabelBox> => {
  if (sampleSize === undefined || boxes.length <= sampleSize) return [...boxes];
  if (sampleSize === 1) return [boxes[0]];

  const last = boxes.length - 1;

  return Array.from({ length: sampleSize }, (_unused, index) => boxes[Math.round((index * last) / (sampleSize - 1))]);
};

const defaultTickLabelAutoAnglesOf = (mode: TickLabelLayoutMode): Array<number> =>
  mode === 'cartesian-x' ? [0, -30, -45, -60, -90] : [0];

const tickLabelAutoRotateOf = (
  guide: IRPlotAxisGuide,
  nodes: ReadonlyArray<IRNode>,
  layout: AxisTickLabelLayoutObject | undefined,
  options: TickLabelLayoutOptions,
): number => {
  const token = axisTickLabelsTokenOf(guide);
  if (token?.rotate !== undefined) return token.rotate;
  if (layout?.rotate === false) return 0;

  const rotate = layout?.rotate;
  const angles = rotate?.angles ?? defaultTickLabelAutoAnglesOf(options.mode);
  const recoverWhenFailed = rotate?.recoverWhenFailed ?? true;

  for (const angle of angles) {
    const boxes = sampleTickLabelBoxes(
      tickLabelBoxesOf(nodes, options.fontSize, angle, options.textMeasurer),
      layout?.sampleSize,
    );
    if (!hasTickLabelOverlap(boxes, options.axis)) return angle;
  }

  return recoverWhenFailed ? 0 : (angles[angles.length - 1] ?? 0);
};

const flushTickLabelBounds = (
  box: TickLabelBox,
  axis: Exclude<TickLabelLayoutAxis, 'both'>,
  range: readonly [number, number],
): IRNode => {
  const [lo, hi] = range[0] <= range[1] ? [range[0], range[1]] : [range[1], range[0]];
  const position: [number, number] = nodePointOf(box.node);
  if (axis === 'x') {
    const width = box.x1 - box.x0;
    if (width >= hi - lo) position[0] = (lo + hi) / 2;
    else if (box.x0 < lo) position[0] += lo - box.x0;
    else if (box.x1 > hi) position[0] -= box.x1 - hi;
  } else {
    const height = box.y1 - box.y0;
    if (height >= hi - lo) position[1] = (lo + hi) / 2;
    else if (box.y0 < lo) position[1] += lo - box.y0;
    else if (box.y1 > hi) position[1] -= box.y1 - hi;
  }

  return { ...box.node, position };
};

const applyTickLabelBounds = (
  boxes: ReadonlyArray<TickLabelBox>,
  axis: TickLabelLayoutAxis,
  range: readonly [number, number] | undefined,
  layout: AxisTickLabelLayoutObject | undefined,
): Array<IRNode> => {
  if (range === undefined || axis === 'both' || layout?.bounds === false) return boxes.map(box => box.node);

  const bounds = layout?.bounds;
  const overflow = bounds?.overflow ?? AxisTickLabelOverflow.Flush;
  if (overflow === AxisTickLabelOverflow.Allow) return boxes.map(box => box.node);

  const tolerance = bounds?.tolerance ?? 1;
  const [lo, hi] = range[0] <= range[1] ? [range[0], range[1]] : [range[1], range[0]];
  if (overflow === AxisTickLabelOverflow.Hide) {
    return boxes
      .filter(box =>
        axis === 'x'
          ? box.x0 >= lo - tolerance && box.x1 <= hi + tolerance
          : box.y0 >= lo - tolerance && box.y1 <= hi + tolerance,
      )
      .map(box => box.node);
  }

  return boxes.map(box => flushTickLabelBounds(box, axis, range));
};

const hideGreedyTickLabels = (
  boxes: ReadonlyArray<TickLabelBox>,
  axis: TickLabelLayoutAxis,
  preserveEnds: boolean,
  separation: number,
): Array<IRNode> => {
  if (boxes.length <= 2) return boxes.map(box => box.node);

  const kept: Array<TickLabelBox> = preserveEnds ? [boxes[0]] : [];
  const last = preserveEnds ? boxes[boxes.length - 1] : undefined;

  for (const box of boxes.slice(preserveEnds ? 1 : 0, preserveEnds ? -1 : undefined)) {
    const conflicts =
      kept.some(keptBox => tickLabelBoxesOverlap(keptBox, box, axis, separation)) ||
      (last !== undefined && tickLabelBoxesOverlap(last, box, axis, separation));
    if (!conflicts) kept.push(box);
  }

  if (last !== undefined && !kept.includes(last)) kept.push(last);

  return kept.sort((a, b) => a.index - b.index).map(box => box.node);
};

const hideParityTickLabels = (
  boxes: ReadonlyArray<TickLabelBox>,
  axis: TickLabelLayoutAxis,
  preserveEnds: boolean,
  separation: number,
): Array<IRNode> => {
  if (!hasTickLabelOverlap(boxes, axis, separation)) return boxes.map(box => box.node);

  for (let stride = 2; stride < boxes.length; stride *= 2) {
    const picked = boxes.filter(
      (_box, index) => index % stride === 0 || (preserveEnds && (index === 0 || index === boxes.length - 1)),
    );
    if (!hasTickLabelOverlap(picked, axis, separation)) return picked.map(box => box.node);
  }

  return hideGreedyTickLabels(boxes, axis, preserveEnds, separation);
};

const applyTickLabelHide = (
  nodes: ReadonlyArray<IRNode>,
  layout: AxisTickLabelLayoutObject | undefined,
  options: TickLabelLayoutOptions,
  rotate: number,
): Array<IRNode> => {
  if (layout?.hide === false) return [...nodes];

  const hide = layout?.hide;
  const strategy = hide?.strategy ?? AxisTickLabelHideStrategy.Greedy;
  const preserveEnds = hide?.preserveEnds ?? true;
  const separation = hide?.separation ?? 0;
  const boxes = tickLabelBoxesOf(nodes, options.fontSize, rotate, options.textMeasurer);
  if (strategy === AxisTickLabelHideStrategy.Parity)
    return hideParityTickLabels(boxes, options.axis, preserveEnds, separation);

  return hideGreedyTickLabels(boxes, options.axis, preserveEnds, separation);
};

const alignRotatedTickLabelEndpoint = (
  node: IRNode,
  fontSize: number,
  rotate: number,
  sideNormal: readonly [number, number] | undefined,
  measure: PlotLabelMeasure,
): IRNode => {
  if (sideNormal === undefined || rotate === 0) return node;

  const size = rotatedLabelSizeOf(node, fontSize, rotate, measure);
  const shift = Math.abs(sideNormal[0]) > 0 ? size.width / 2 : size.height / 2;
  const [x, y] = nodePointOf(node);

  return { ...node, position: [x + sideNormal[0] * shift, y + sideNormal[1] * shift] };
};

/** 按坐标轴刻度标签布局策略执行自动旋转、重叠隐藏与边界收敛 */
export const layoutTickLabelNodes = (
  guide: IRPlotAxisGuide,
  nodes: ReadonlyArray<IRNode>,
  options: TickLabelLayoutOptions,
): Array<IRNode> => {
  if (nodes.length === 0) return [];

  const token = axisTickLabelsTokenOf(guide) ?? {};
  const layout = token.layout;
  if (layout === false) {
    const rotate = token.rotate ?? 0;
    return nodes
      .map(node => ({ ...node, ...(token.rotate !== undefined ? { rotate: token.rotate } : {}) }))
      .map(node =>
        alignRotatedTickLabelEndpoint(node, options.fontSize, rotate, options.sideNormal, options.textMeasurer),
      );
  }

  const layoutObject = layout === undefined ? undefined : layout;
  const rotate = tickLabelAutoRotateOf(guide, nodes, layoutObject, options);
  const hasFixedRotate = token.rotate !== undefined;
  const rotated = nodes
    .map(node => ({ ...node, ...(rotate !== 0 || hasFixedRotate ? { rotate } : {}) }))
    .map(node =>
      alignRotatedTickLabelEndpoint(node, options.fontSize, rotate, options.sideNormal, options.textMeasurer),
    );
  if (nodes.length === 1) return rotated;

  const visible = applyTickLabelHide(rotated, layoutObject, options, rotate);

  return applyTickLabelBounds(
    tickLabelBoxesOf(visible, options.fontSize, rotate, options.textMeasurer),
    options.axis,
    options.axisRange,
    layoutObject,
  );
};
