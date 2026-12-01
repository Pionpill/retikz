import type { IRNode, IRPath, IRScope, IRStep } from '@retikz/core';

import type { CoordinateFrame, DimensionRole, LoweredGuide, ProvenanceContext } from '../../contract';
import { RetikzPlotError } from '../../error';
import { resolveGuideTicks, resolveVisibleGuideTicks } from '../../resolve/guide';
import type { IRPlotAxisGuide } from '../../schemas';
import { AxisPlacementKind } from '../../schemas';
import type { PlotLabelMeasure } from '../../shared';
import { DEFAULT_AXIS_LABEL_GAP, guideTextSourceProps } from '../../shared';
import type { Segment, TickShapePlacement } from './axis-shared';
import {
  lineStyleProps,
  axisLineStyleOf,
  assertNoCartesianOnlyAxisLineGeometry,
  axisTickLengthOf,
  axisTickLineStyleOf,
  axisTitlePlacementRatioOf,
  axisTitleRotateOf,
  shiftedAxisTitlePosition,
  axisTitleTextStyleOf,
  axisTickShapeNodesOf,
  axisTickLabelStyleOf,
  axisTickLabelGapOf,
  axisTitleOf,
  segmentsToPath,
  guideScopeProps,
} from './axis-shared';
import { rotatedLabelSizeOf, layoutTickLabelNodes } from './tick-label';

/** 把一串屏幕点连成一条折线 Path（move + line steps）；点数 < 2 返回 null */
const polylinePath = (points: ReadonlyArray<readonly [number, number]>): IRPath | null => {
  if (points.length < 2) return null;

  const steps: Array<IRStep> = [
    { type: 'step', kind: 'move', to: [points[0][0], points[0][1]] },
    ...points.slice(1).map((point): IRStep => ({ type: 'step', kind: 'line', to: [point[0], point[1]] })),
  ];

  return { type: 'path', children: steps };
};

/** 自定义坐标系轴线密采样点数（沿投影曲线取样连成轴线） */
const CUSTOM_AXIS_SAMPLES = 40;

/**
 * 自定义坐标系的曲线轴（通用 path-aware 轴）：沿 projectRoles 投影密采样画轴线 + 在 scale 刻度处放刻度 / 标签
 * @description 取该维度的位置 scale 刻度、其余角色锚在各自 scale 首刻度（≈ domain 起点），按 frame.roles 序喂 projectRoles
 *   得轴线（任意曲线）与刻度点；刻度短线 / 标签沿局部切向的法线摆。frame 无 roleScales[dimension] → 不画（返回空）。
 *   通用性即「轴 = 参数路径」：直线 / 拱 / 圆 / 螺旋同一套画法。自定义坐标系暂不生成网格
 */
export const lowerCustomAxis = (
  frame: CoordinateFrame,
  guide: IRPlotAxisGuide,
  fontSize: number,
  context: ProvenanceContext | undefined,
  measure: PlotLabelMeasure,
): LoweredGuide => {
  assertNoCartesianOnlyAxisLineGeometry(guide);
  if (guide.placement?.kind === AxisPlacementKind.Origin) {
    throw new RetikzPlotError('plot: origin axis placement is only supported for cartesian axes');
  }

  const scale = frame.roleScales?.[guide.dimension];
  if (!scale) return { gridLayer: null, axisLayer: null };

  const candidateTicks = resolveGuideTicks(scale, guide.ticks, guide.tickLabels || undefined);
  const ticks = resolveVisibleGuideTicks(candidateTicks, guide.ticks, value => scale.coordinate(value));
  const numericTicks = ticks.values
    .map((value, index) => ({ value: Number(value), label: ticks.labels[index] }))
    .filter(tick => Number.isFinite(tick.value));
  if (numericTicks.length === 0) return { gridLayer: null, axisLayer: null };

  const tickLength = axisTickLengthOf(guide);
  const tickLabelGap = axisTickLabelGapOf(guide);
  const tickLabelStyle = axisTickLabelStyleOf(guide);
  const showLabels = tickLabelStyle !== false;
  const labelGap = DEFAULT_AXIS_LABEL_GAP;

  // 其它角色锚在各自 scale 首刻度（≈ domain 起点）；按 frame.roles 序拼 values 喂 projectRoles
  const anchorFor = (role: DimensionRole): unknown => {
    const roleScale = frame.roleScales?.[role];
    return roleScale ? roleScale.ticks().values[0] : 0;
  };

  const projectAt = (value: number): [number, number] | null =>
    frame.projectRoles(frame.roles.map(role => (role === guide.dimension ? value : anchorFor(role))));

  const lo = numericTicks[0].value;
  const hi = numericTicks[numericTicks.length - 1].value;
  const span = hi - lo;

  // 轴线：在维度范围内密采样连折线（任意投影曲线）
  const linePoints: Array<[number, number]> = [];

  for (let i = 0; i <= CUSTOM_AXIS_SAMPLES; i += 1) {
    const point = projectAt(lo + (span * i) / CUSTOM_AXIS_SAMPLES);
    if (point) linePoints.push(point);
  }

  const axisLinePath = polylinePath(linePoints);

  // 刻度与标签优先使用映射后参数的解析切向，缺省使用邻近投影差分
  const epsilon = span === 0 ? 1 : span * 1e-3;
  const valuesAt = (value: number): Array<unknown> =>
    frame.roles.map(role => (role === guide.dimension ? value : anchorFor(role)));

  // 该刻度点的位置与切向共享映射后参数
  const pointAndTangent = (value: number): [[number, number], [number, number]] | null => {
    if (frame.tangentAt) {
      if (!frame.mapRoles || !frame.projectMappedRoles) {
        throw new RetikzPlotError('Coordinate tangentAt requires mapRoles and projectMappedRoles');
      }
      const mapped = frame.mapRoles(valuesAt(value));
      if (mapped === null) return null;
      const origin = frame.projectMappedRoles(mapped);
      const tangent = frame.tangentAt(guide.dimension, mapped);
      return origin && tangent ? [origin, tangent] : null;
    }

    const point = projectAt(value);
    if (!point) return null;

    const before = projectAt(value - epsilon) ?? point;
    const after = projectAt(value + epsilon) ?? point;

    return [point, [after[0] - before[0], after[1] - before[1]]];
  };

  const tickSegments: Array<Segment> = [];
  const tickShapePlacements: Array<TickShapePlacement> = [];
  const tickLabelNodes: Array<IRNode> = [];

  for (const tick of numericTicks) {
    const resolved = pointAndTangent(tick.value);
    if (!resolved) continue;

    const [point, tangent] = resolved;
    const length = Math.hypot(tangent[0], tangent[1]) || 1;
    const normal: [number, number] = [-tangent[1] / length, tangent[0] / length];
    const unitTangent: [number, number] = [tangent[0] / length, tangent[1] / length];
    tickSegments.push([point, [point[0] + normal[0] * tickLength, point[1] + normal[1] * tickLength]]);
    tickShapePlacements.push({ point, normal, tangent: unitTangent });
    if (showLabels) {
      const size = measure(
        { type: 'node', text: tick.label, ...guideTextSourceProps(tickLabelStyle, fontSize) },
        fontSize,
      );
      const offset =
        tickLength + tickLabelGap + (Math.abs(normal[0]) * size.width + Math.abs(normal[1]) * size.height) / 2;
      tickLabelNodes.push({
        type: 'node',
        position: [point[0] + normal[0] * offset, point[1] + normal[1] * offset],
        text: tick.label,
        ...guideTextSourceProps(tickLabelStyle, fontSize),
      });
    }
  }

  const labels: Array<IRNode> = layoutTickLabelNodes(guide, tickLabelNodes, {
    fontSize,
    textMeasurer: measure,
    mode: 'generic',
    axis: 'both',
  });
  const title = axisTitleOf(guide);
  if (title !== null) {
    const placementRatio = axisTitlePlacementRatioOf(title.placement);
    const resolved = pointAndTangent(lo + span * placementRatio);
    if (resolved) {
      const [point, tangent] = resolved;
      const length = Math.hypot(tangent[0], tangent[1]) || 1;
      const normal: [number, number] = [-tangent[1] / length, tangent[0] / length];
      const unitTangent: [number, number] = [tangent[0] / length, tangent[1] / length];
      const rotate = axisTitleRotateOf(title, undefined, unitTangent);
      const titleStyle = axisTitleTextStyleOf(title, unitTangent);
      const titleSize = rotatedLabelSizeOf(
        { type: 'node', text: title.text, ...guideTextSourceProps(titleStyle, fontSize) },
        fontSize,
        rotate ?? 0,
        measure,
      );
      const labelBand = Math.max(
        0,
        ...labels.map(node => {
          const size = rotatedLabelSizeOf(node, fontSize, node.rotate ?? 0, measure);
          return Math.abs(normal[0]) * size.width + Math.abs(normal[1]) * size.height;
        }),
      );
      const offset =
        tickLength +
        tickLabelGap +
        labelBand +
        (title.padding ?? labelGap) +
        (Math.abs(normal[0]) * titleSize.width + Math.abs(normal[1]) * titleSize.height) / 2;
      const basePosition: [number, number] = [point[0] + normal[0] * offset, point[1] + normal[1] * offset];
      labels.push({
        type: 'node',
        position: shiftedAxisTitlePosition(basePosition, unitTangent, normal, title.shift),
        text: title.text,
        ...guideTextSourceProps(titleStyle, fontSize),
        ...(rotate !== undefined ? { rotate } : {}),
      });
    }
  }

  const lineChildren: Array<IRPath> = [];
  const axisLineStyle = axisLineStyleOf(guide);
  if (axisLinePath && axisLineStyle !== false)
    lineChildren.push({ ...axisLinePath, style: { ...axisLinePath.style, ...lineStyleProps(axisLineStyle) } });
  const tickLineStyle = axisTickLineStyleOf(guide);
  const tickPath = tickLineStyle === false ? null : segmentsToPath(tickSegments, tickLineStyle);
  if (tickPath) lineChildren.push(tickPath);
  const tickShapeNodes = axisTickShapeNodesOf(guide, tickShapePlacements);
  const axisChildren: Array<IRPath | IRNode> = [...lineChildren, ...tickShapeNodes, ...labels];
  if (axisChildren.length === 0) return { gridLayer: null, axisLayer: null };

  const axisLayer: IRScope = {
    type: 'scope',
    ...guideScopeProps(guide, 'axis', context),
    children: axisChildren,
    defaults: {
      path: {
        style: { stroke: 'currentColor' },
      },
      node: {
        style: { stroke: 'none', fill: 'none' },
        layout: { padding: 0 },
      },
    },
  };

  return { gridLayer: null, axisLayer };
};
