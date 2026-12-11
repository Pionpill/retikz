import type { IRNode, IRPath, IRStep } from '@retikz/core';
import type { IRDataScalarValue } from '@retikz/data';

import { guideLayerId, guideLayerMeta } from '../../contract';
import type { PositionScale, ProvenanceContext, TickSet } from '../../contract';
import { RetikzPlotError } from '../../error';
import { resolveGuideTicks, resolveVisibleGuideTicks } from '../../resolve/guide';
import {
  AxisLineExtentTarget,
  AxisTickMarkKind,
  AxisTickShapeOrientation,
  AxisTitleAnchor,
  AxisTitleOrientation,
  AxisTitlePlacementKeyword,
  PlotLayerZIndex,
} from '../../schemas';
import type { IRPlotAxisGuide } from '../../schemas';
import { DEFAULT_AXIS_LABEL_GAP, DEFAULT_AXIS_TICK_LENGTH } from '../../shared';
import type { GuideTextStyle } from '../../shared';

/** 一段直线（首尾两点） */
export type Segment = [readonly [number, number], readonly [number, number]];

/** 启用状态下的坐标轴主线配置 */
export type AxisLineToken = Exclude<NonNullable<IRPlotAxisGuide['line']>, false>;

/** 坐标轴刻度配置 */
export type AxisTicksToken = NonNullable<IRPlotAxisGuide['ticks']>;

/** 单个形状刻度标记的锚点、法向与切向 */
export type TickShapePlacement = {
  point: readonly [number, number];
  normal: readonly [number, number];
  tangent: readonly [number, number];
};

type GuideLineStyle = Partial<
  Pick<NonNullable<IRPath['style']>, 'stroke' | 'strokeWidth' | 'opacity' | 'dashPattern' | 'dashOffset' | 'lineCap'>
> & {
  drawOpacity?: number;
};

type GuidePathStyle = Partial<
  Pick<NonNullable<IRPath['style']>, 'stroke' | 'strokeWidth' | 'opacity' | 'dashPattern' | 'dashOffset' | 'lineCap'>
>;

type AxisTickMarkToken = Exclude<NonNullable<AxisTicksToken['mark']>, false>;

type AxisShapeTickMarkToken = Exclude<AxisTickMarkToken, { kind: 'line' }>;

type AxisTitleToken = Exclude<NonNullable<IRPlotAxisGuide['title']>, string>;

type AxisTitlePlacementValue = NonNullable<AxisTitleToken['placement']>;

type AxisTitleTokenOrientation = NonNullable<AxisTitleToken['orientation']>;

type AxisTitleTokenAnchor = NonNullable<AxisTitleToken['anchor']>;

type AxisTitleShiftValue = NonNullable<AxisTitleToken['shift']>;

type AxisTitleLayoutValue = NonNullable<AxisTitleToken['layout']>;

type AxisTitleConfig = {
  text: IRNode['text'];
  padding?: number;
  placement?: AxisTitlePlacementValue;
  orientation?: AxisTitleTokenOrientation;
  anchor?: AxisTitleTokenAnchor;
  shift?: AxisTitleShiftValue;
  layout?: AxisTitleLayoutValue;
} & GuideTextStyle;

type AxisGridToken = Exclude<NonNullable<IRPlotAxisGuide['grid']>, boolean>;

type AxisMinorGridToken = Exclude<NonNullable<AxisGridToken['minor']>, false>;

type AxisGridTickOptions = Pick<AxisGridToken, 'ticks' | 'density' | 'includeDomain' | 'bandPosition'>;

const textStyleProps = (style: GuideTextStyle | undefined): GuideTextStyle => ({
  ...(style?.font !== undefined ? { font: style.font } : {}),
  ...(style?.textColor !== undefined ? { textColor: style.textColor } : {}),
  ...(style?.opacity !== undefined ? { opacity: style.opacity } : {}),
  ...(style?.textAlign !== undefined ? { textAlign: style.textAlign } : {}),
  ...(style?.lineHeight !== undefined ? { lineHeight: style.lineHeight } : {}),
  ...(style?.textWrap !== undefined ? { textWrap: style.textWrap } : {}),
  ...(style?.textOverflow !== undefined ? { textOverflow: style.textOverflow } : {}),
  ...(style?.maxTextWidth !== undefined ? { maxTextWidth: style.maxTextWidth } : {}),
  ...(style?.rotate !== undefined ? { rotate: style.rotate } : {}),
});

const angleOf = (vector: readonly [number, number]): number => (Math.atan2(vector[1], vector[0]) * 180) / Math.PI;

const axisShapeTickMarkOf = (guide: IRPlotAxisGuide): AxisShapeTickMarkToken | null => {
  const mark = guide.ticks?.mark;
  return mark !== undefined && mark !== false && mark.kind !== AxisTickMarkKind.Line ? mark : null;
};

const shapeMarkSizeOf = (mark: AxisShapeTickMarkToken): { width: number; height: number; offset: number } => {
  const size = mark.size ?? 4;
  const width = mark.width ?? size;
  const height = mark.height ?? size;

  return { width, height, offset: mark.offset ?? Math.max(width, height) / 2 };
};

const axisTitleAnchorAlignTokenOf = (
  anchor: AxisTitleTokenAnchor | undefined,
): 'start' | 'center' | 'end' | undefined => {
  if (anchor === undefined || anchor === AxisTitleAnchor.Auto) return undefined;
  if (typeof anchor === 'string') return anchor;
  return anchor.align;
};

const axisTitleAlignOf = (
  title: AxisTitleConfig,
  tangent: readonly [number, number],
): GuideTextStyle['textAlign'] | undefined => {
  const align = axisTitleAnchorAlignTokenOf(title.anchor);
  if (align === undefined) return undefined;
  if (align === AxisTitleAnchor.Center) return 'middle';
  if (Math.abs(tangent[0]) < Math.abs(tangent[1])) return 'middle';

  const positiveDirectionGoesRight = tangent[0] >= 0;
  if (align === AxisTitleAnchor.Start) return positiveDirectionGoesRight ? 'start' : 'end';

  return positiveDirectionGoesRight ? 'end' : 'start';
};

const axisTickShapeRefOf = (mark: AxisShapeTickMarkToken): IRNode['shape'] => {
  switch (mark.kind) {
    case AxisTickMarkKind.Circle:
      return 'circle';
    case AxisTickMarkKind.Square:
      return 'rectangle';
    case AxisTickMarkKind.Triangle:
      return { type: 'polygon', params: { sides: 3 } };
    case AxisTickMarkKind.Diamond:
      return 'diamond';
    default:
      return 'shape' in mark ? mark.shape : 'rectangle';
  }
};

const axisTickShapeBaseRotationOf = (
  orientation: AxisShapeTickMarkToken['orientation'],
  placement: TickShapePlacement,
): number => {
  switch (orientation) {
    case AxisTickShapeOrientation.Outward:
      return angleOf(placement.normal);
    case AxisTickShapeOrientation.Inward:
      return angleOf(placement.normal) + 180;
    case AxisTickShapeOrientation.Axis:
      return angleOf(placement.tangent);
    default:
      return 0;
  }
};

const axisTickShapeRotationOf = (mark: AxisShapeTickMarkToken, placement: TickShapePlacement): number | undefined => {
  const rotate = axisTickShapeBaseRotationOf(mark.orientation, placement) + (mark.rotate ?? 0);
  return rotate === 0 ? undefined : rotate;
};

/** 在保留既有顺序的前提下，按最终投影位置追加缺失的 scale range 首尾边界 */
const appendMissingScaleRangeBoundaries = (scale: PositionScale, coordinates: Array<number>): Array<number> => {
  const range = scale.range();
  const boundaries = range[0] === range[1] ? [range[0]] : [range[0], range[1]];
  const result = [...coordinates];

  boundaries.forEach(boundary => {
    if (!Number.isFinite(boundary)) return;
    if (result.some(existing => Number.isFinite(existing) && Math.abs(existing - boundary) <= 1e-6)) return;
    result.push(boundary);
  });

  return result;
};

const resolveLineStyleProps = (style: GuideLineStyle | undefined): GuidePathStyle => ({
  ...(style?.stroke !== undefined ? { stroke: style.stroke } : {}),
  ...(style?.strokeWidth !== undefined ? { strokeWidth: style.strokeWidth } : {}),
  ...(style?.opacity !== undefined
    ? { opacity: style.opacity }
    : style?.drawOpacity !== undefined
      ? { opacity: { stroke: style.drawOpacity } }
      : {}),
  ...(style?.dashPattern !== undefined ? { dashPattern: style.dashPattern } : {}),
  ...(style?.dashOffset !== undefined ? { dashOffset: style.dashOffset } : {}),
  ...(style?.lineCap !== undefined ? { lineCap: style.lineCap } : {}),
});

const axisTickLineMarkOf = (
  guide: IRPlotAxisGuide,
): { length: number; line: GuidePathStyle | false } | false | null => {
  const mark = guide.ticks?.mark;
  if (mark === false) return false;
  if (mark === undefined) {
    return {
      length: guide.ticks?.length ?? DEFAULT_AXIS_TICK_LENGTH,
      line: guide.ticks?.line === false ? false : resolveLineStyleProps(guide.ticks?.line),
    };
  }

  if (mark.kind !== AxisTickMarkKind.Line) return null;

  return {
    length: mark.length ?? DEFAULT_AXIS_TICK_LENGTH,
    line: mark.line === false ? false : resolveLineStyleProps(mark.line),
  };
};

/** 提取指南线段样式字段为 Core Path 样式 */
export const lineStyleProps = resolveLineStyleProps;

/** 读取坐标轴主线样式，关闭时返回 false */
export const axisLineStyleOf = (guide: IRPlotAxisGuide): GuidePathStyle | false =>
  guide.line === false ? false : resolveLineStyleProps(guide.line);

/** 读取启用状态下的坐标轴主线对象配置 */
export const axisLineTokenOf = (guide: IRPlotAxisGuide): AxisLineToken | undefined =>
  guide.line !== undefined && guide.line !== false ? guide.line : undefined;

/** 校验非笛卡尔坐标轴未使用仅限笛卡尔的箭头与数据范围主线配置 */
export const assertNoCartesianOnlyAxisLineGeometry = (guide: IRPlotAxisGuide): void => {
  const line = axisLineTokenOf(guide);
  if (line === undefined) return;
  if (line.arrow !== undefined || (line.extent !== undefined && line.extent !== AxisLineExtentTarget.PlotArea)) {
    throw new RetikzPlotError('plot: axis line arrow and data extent are only supported for cartesian axes');
  }
};

/** 计算坐标轴刻度在法向占用的长度 */
export const axisTickLengthOf = (guide: IRPlotAxisGuide): number => {
  const line = axisTickLineMarkOf(guide);
  if (line !== null) return line === false ? 0 : line.length;

  const shape = axisShapeTickMarkOf(guide);
  if (shape === null) return DEFAULT_AXIS_TICK_LENGTH;

  const size = shapeMarkSizeOf(shape);

  return size.offset + Math.max(size.width, size.height) / 2;
};

/** 读取线段刻度样式，非线段或关闭时返回 false */
export const axisTickLineStyleOf = (guide: IRPlotAxisGuide): GuidePathStyle | false => {
  const line = axisTickLineMarkOf(guide);
  if (line === null || line === false || line.line === false) return false;
  return line.line;
};

/** 将轴标题位置关键字或数值折算为 [0, 1] 沿轴比例 */
export const axisTitlePlacementRatioOf = (placement: AxisTitlePlacementValue | undefined): number => {
  if (typeof placement === 'number') return placement;

  switch (placement) {
    case AxisTitlePlacementKeyword.AtStart:
      return 0;
    case AxisTitlePlacementKeyword.VeryNearStart:
      return 0.125;
    case AxisTitlePlacementKeyword.NearStart:
      return 0.25;
    case AxisTitlePlacementKeyword.NearEnd:
      return 0.75;
    case AxisTitlePlacementKeyword.VeryNearEnd:
      return 0.875;
    case AxisTitlePlacementKeyword.AtEnd:
      return 1;
    default:
      return 0.5;
  }
};

/** 归一化轴标题配置对象，未配置标题时返回 null */
export const axisTitleOf = (guide: IRPlotAxisGuide): AxisTitleConfig | null => {
  if (guide.title === undefined) return null;
  if (typeof guide.title === 'string') return { text: guide.title };

  return {
    text: guide.title.text,
    padding: guide.title.padding,
    placement: guide.title.placement,
    orientation: guide.title.orientation,
    anchor: guide.title.anchor,
    shift: guide.title.shift,
    layout: guide.title.layout,
    ...textStyleProps(guide.title),
  };
};

/** 计算轴标题最终旋转角度 */
export const axisTitleRotateOf = (
  title: AxisTitleConfig,
  fallback: number | undefined,
  axisTangent: readonly [number, number] | undefined,
): number | undefined => {
  if (title.rotate !== undefined) return title.rotate;
  if (title.orientation === AxisTitleOrientation.Horizontal) return 0;
  if (title.orientation === AxisTitleOrientation.Axis && axisTangent !== undefined) return angleOf(axisTangent);

  return fallback;
};

/** 按切向与法向偏移计算轴标题最终锚点坐标 */
export const shiftedAxisTitlePosition = (
  position: readonly [number, number],
  tangent: readonly [number, number],
  normal: readonly [number, number],
  shift: AxisTitleShiftValue | undefined,
): [number, number] => {
  const along = shift?.along ?? 0;
  const outward = shift?.normal ?? 0;

  return [
    position[0] + tangent[0] * along + normal[0] * outward,
    position[1] + tangent[1] * along + normal[1] * outward,
  ];
};

/** 结合锚点方向与切向解析轴标题文字样式 */
export const axisTitleTextStyleOf = (title: AxisTitleConfig, tangent: readonly [number, number]): GuideTextStyle => {
  const anchorAlign = axisTitleAlignOf(title, tangent);
  return { ...textStyleProps(title), ...(anchorAlign !== undefined ? { textAlign: anchorAlign } : {}) };
};

/** 生成形状刻度标记对应的 Core Node 列表 */
export const axisTickShapeNodesOf = (
  guide: IRPlotAxisGuide,
  placements: ReadonlyArray<TickShapePlacement>,
): Array<IRNode> => {
  const mark = axisShapeTickMarkOf(guide);
  if (mark === null) return [];

  const { width, height, offset } = shapeMarkSizeOf(mark);

  return placements.map((placement): IRNode => {
    const rotate = axisTickShapeRotationOf(mark, placement);
    return {
      type: 'node',
      position: [placement.point[0] + placement.normal[0] * offset, placement.point[1] + placement.normal[1] * offset],
      shape: axisTickShapeRefOf(mark),
      ...(rotate !== undefined ? { rotate } : {}),
      style: {
        fill: mark.fill ?? 'currentColor',
        ...(mark.stroke !== undefined ? { stroke: mark.stroke } : {}),
        ...(mark.strokeWidth !== undefined ? { strokeWidth: mark.strokeWidth } : {}),
        ...(mark.opacity !== undefined ? { opacity: mark.opacity } : {}),
        ...(mark.drawOpacity !== undefined ? { opacity: { stroke: mark.drawOpacity } } : {}),
      },
      layout: {
        padding: 0,
        minimumSize: { width, height },
      },
    };
  });
};

/** 读取刻度标签文字样式，关闭标签时返回 false */
export const axisTickLabelStyleOf = (guide: IRPlotAxisGuide): GuideTextStyle | false =>
  guide.tickLabels === false ? false : textStyleProps(guide.tickLabels);

/** 读取刻度与刻度标签之间的间距 */
export const axisTickLabelGapOf = (guide: IRPlotAxisGuide): number =>
  guide.tickLabels !== false ? (guide.tickLabels?.gap ?? DEFAULT_AXIS_LABEL_GAP) : DEFAULT_AXIS_LABEL_GAP;

/** 读取对象形态的网格配置 */
export const axisGridTokenOf = (guide: IRPlotAxisGuide): AxisGridToken | undefined =>
  typeof guide.grid === 'object' ? guide.grid : undefined;

/** 读取启用状态下的次网格配置 */
export const axisMinorGridTokenOf = (grid: AxisGridToken | undefined): AxisMinorGridToken | undefined =>
  grid?.minor !== undefined && grid.minor !== false ? grid.minor : undefined;

/** 提取网格线样式 */
export const axisGridStyleOf = (grid: AxisGridToken | AxisMinorGridToken | undefined): GuidePathStyle | undefined =>
  grid === undefined ? undefined : lineStyleProps(grid);

/** 计算带状比例尺上按 bandPosition 偏移后的网格线坐标 */
export const gridCoordinateOf = (
  scale: PositionScale,
  value: IRDataScalarValue,
  bandPosition: number | undefined,
): number => {
  const coordinate = scale.coordinate(value);
  if (!Number.isFinite(coordinate) || !Number.isFinite(scale.bandwidth) || scale.bandwidth <= 0) return coordinate;
  return coordinate + ((bandPosition ?? 0.5) - 0.5) * scale.bandwidth;
};

/** 解析网格线在坐标轴上的全部可见投影位置 */
export const resolveAxisGridCoordinates = (
  scale: PositionScale,
  fallbackTicks: TickSet,
  options: AxisGridTickOptions | undefined,
  coordinate: (value: IRDataScalarValue) => number,
): Array<number> => {
  const candidateTicks = options?.ticks === undefined ? fallbackTicks : resolveGuideTicks(scale, options.ticks);
  const visibleTicks =
    options?.density === undefined
      ? candidateTicks
      : resolveVisibleGuideTicks(candidateTicks, { density: options.density }, coordinate);
  const coordinates = visibleTicks.values.map(coordinate);

  return options?.includeDomain === true ? appendMissingScaleRangeBoundaries(scale, coordinates) : coordinates;
};

/** 过滤与主网格重合的次网格投影位置 */
export const filterOverlappingGridCoordinates = (
  coordinates: Array<number>,
  referenceCoordinates: ReadonlyArray<number>,
): Array<number> => {
  const finiteReferenceCoordinates = referenceCoordinates.filter(value => Number.isFinite(value));
  return coordinates.filter(
    projected =>
      !finiteReferenceCoordinates.some(referenceProjected => Math.abs(referenceProjected - projected) <= 1e-6),
  );
};

/** 把若干直线段拼成一条多子路径 Path（每段一对 move/line）；空段返回 null */
export const segmentsToPath = (segments: Array<Segment>, style?: GuideLineStyle): IRPath | null => {
  if (segments.length === 0) return null;

  const steps: Array<IRStep> = segments.flatMap(([from, to]) => [
    { type: 'step', kind: 'move', to: [from[0], from[1]] },
    { type: 'step', kind: 'line', to: [to[0], to[1]] },
  ]);

  return { type: 'path', style: lineStyleProps(style), children: steps };
};

/**
 * 轴 / 网格 scope 的 id + meta props（provenance 开时按 guide owner 合成 plot-local id + layer 来源 meta）
 * @description provenance 关（context undefined）→ 仅在用户给 guide.id 时绑裸 id、无 meta。
 *   开 → 显式 guide.id 生成 axis owner 与 grid phase id；匿名 composition guide 由 coordinateView 消歧
 */
export const guideScopeProps = (
  guide: IRPlotAxisGuide,
  layer: 'axis' | 'grid',
  context: ProvenanceContext | undefined,
): { id?: string; meta?: ReturnType<typeof guideLayerMeta>; zIndex: number } => {
  const zIndex = layer === 'grid' ? PlotLayerZIndex.Grid : (guide.layer?.zIndex ?? PlotLayerZIndex.Axis);
  if (!context) return { ...(layer === 'axis' && guide.id ? { id: guide.id } : {}), zIndex };

  const id = guideLayerId(context.plotId, guide.id, layer, guide.dimension, guide.coordinateView);

  return { ...(id !== undefined ? { id } : {}), meta: guideLayerMeta(layer, guide.dimension), zIndex };
};
