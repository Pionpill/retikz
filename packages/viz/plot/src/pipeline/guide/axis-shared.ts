import type { IRNode, IRPath, IRStep } from '@retikz/core';
import type { IRDataScalarValue } from '@retikz/data';

import type { PositionScale, ProvenanceContext, TickSet } from '../../contract';
import { guideLayerId, guideLayerMeta } from '../../contract';
import { RetikzPlotError } from '../../error';
import { resolveGuideTicks, resolveVisibleGuideTicks } from '../../resolve/guide';
import type { IRPlotAxisGuide } from '../../schemas';
import {
  AxisLineExtentTarget,
  AxisTickMarkKind,
  AxisTickShapeOrientation,
  AxisTitleAnchor,
  AxisTitleOrientation,
  AxisTitlePlacementKeyword,
  PlotLayerZIndex,
} from '../../schemas';
import type { GuideTextStyle } from '../../shared';
import { DEFAULT_AXIS_LABEL_GAP, DEFAULT_AXIS_TICK_LENGTH } from '../../shared';

/** 一段直线（首尾两点） */
export type Segment = [readonly [number, number], readonly [number, number]];

type GuideLineStyle = Partial<
  Pick<NonNullable<IRPath['style']>, 'stroke' | 'strokeWidth' | 'opacity' | 'dashPattern' | 'dashOffset' | 'lineCap'>
> & {
  drawOpacity?: number;
};

type GuidePathStyle = Partial<
  Pick<NonNullable<IRPath['style']>, 'stroke' | 'strokeWidth' | 'opacity' | 'dashPattern' | 'dashOffset' | 'lineCap'>
>;

export const lineStyleProps = (style: GuideLineStyle | undefined): GuidePathStyle => ({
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

export const axisLineStyleOf = (guide: IRPlotAxisGuide): GuidePathStyle | false =>
  guide.line === false ? false : lineStyleProps(guide.line);

export type AxisLineToken = Exclude<NonNullable<IRPlotAxisGuide['line']>, false>;

export const axisLineTokenOf = (guide: IRPlotAxisGuide): AxisLineToken | undefined =>
  guide.line !== undefined && guide.line !== false ? guide.line : undefined;

const hasCartesianOnlyAxisLineGeometry = (guide: IRPlotAxisGuide): boolean => {
  const line = axisLineTokenOf(guide);
  if (line === undefined) return false;
  return line.arrow !== undefined || (line.extent !== undefined && line.extent !== AxisLineExtentTarget.PlotArea);
};

export const assertNoCartesianOnlyAxisLineGeometry = (guide: IRPlotAxisGuide): void => {
  if (hasCartesianOnlyAxisLineGeometry(guide)) {
    throw new RetikzPlotError('plot: axis line arrow and data extent are only supported for cartesian axes');
  }
};

export type AxisTicksToken = NonNullable<IRPlotAxisGuide['ticks']>;

type AxisTickMarkToken = Exclude<NonNullable<AxisTicksToken['mark']>, false>;

type AxisShapeTickMarkToken = Exclude<AxisTickMarkToken, { kind: 'line' }>;

type AxisTitleToken = Exclude<NonNullable<IRPlotAxisGuide['title']>, string>;

type AxisTitlePlacementValue = NonNullable<AxisTitleToken['placement']>;

type AxisTitleTokenOrientation = NonNullable<AxisTitleToken['orientation']>;

type AxisTitleTokenAnchor = NonNullable<AxisTitleToken['anchor']>;

type AxisTitleShiftValue = NonNullable<AxisTitleToken['shift']>;

type AxisTitleLayoutValue = NonNullable<AxisTitleToken['layout']>;

const axisTickLineMarkOf = (
  guide: IRPlotAxisGuide,
): { length: number; line: GuidePathStyle | false } | false | null => {
  const mark = guide.ticks?.mark;
  if (mark === false) return false;
  if (mark === undefined) {
    return {
      length: guide.ticks?.length ?? DEFAULT_AXIS_TICK_LENGTH,
      line: guide.ticks?.line === false ? false : lineStyleProps(guide.ticks?.line),
    };
  }

  if (mark.kind !== AxisTickMarkKind.Line) return null;

  return {
    length: mark.length ?? DEFAULT_AXIS_TICK_LENGTH,
    line: mark.line === false ? false : lineStyleProps(mark.line),
  };
};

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

export const axisTickLengthOf = (guide: IRPlotAxisGuide): number => {
  const line = axisTickLineMarkOf(guide);
  if (line !== null) return line === false ? 0 : line.length;

  const shape = axisShapeTickMarkOf(guide);
  if (shape === null) return DEFAULT_AXIS_TICK_LENGTH;

  const size = shapeMarkSizeOf(shape);

  return size.offset + Math.max(size.width, size.height) / 2;
};

export const axisTickLineStyleOf = (guide: IRPlotAxisGuide): GuidePathStyle | false => {
  const line = axisTickLineMarkOf(guide);
  if (line === null || line === false || line.line === false) return false;
  return line.line;
};

export const axisTitlePlacementRatioOf = (placement: AxisTitlePlacementValue | undefined): number => {
  if (typeof placement === 'number') return placement;
  if (placement === AxisTitlePlacementKeyword.AtStart) return 0;
  if (placement === AxisTitlePlacementKeyword.VeryNearStart) return 0.125;
  if (placement === AxisTitlePlacementKeyword.NearStart) return 0.25;
  if (placement === AxisTitlePlacementKeyword.NearEnd) return 0.75;
  if (placement === AxisTitlePlacementKeyword.VeryNearEnd) return 0.875;
  if (placement === AxisTitlePlacementKeyword.AtEnd) return 1;

  return 0.5;
};

const angleOf = (vector: readonly [number, number]): number => (Math.atan2(vector[1], vector[0]) * 180) / Math.PI;

export const axisTitleOf = (
  guide: IRPlotAxisGuide,
):
  | ({
      text: IRNode['text'];
      padding?: number;
      placement?: AxisTitlePlacementValue;
      orientation?: AxisTitleTokenOrientation;
      anchor?: AxisTitleTokenAnchor;
      shift?: AxisTitleShiftValue;
      layout?: AxisTitleLayoutValue;
    } & GuideTextStyle)
  | null => {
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

export const axisTitleRotateOf = (
  title: NonNullable<ReturnType<typeof axisTitleOf>>,
  fallback: number | undefined,
  axisTangent: readonly [number, number] | undefined,
): number | undefined => {
  if (title.rotate !== undefined) return title.rotate;
  if (title.orientation === AxisTitleOrientation.Horizontal) return 0;
  if (title.orientation === AxisTitleOrientation.Axis && axisTangent !== undefined) return angleOf(axisTangent);

  return fallback;
};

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

const axisTitleAnchorAlignTokenOf = (
  anchor: AxisTitleTokenAnchor | undefined,
): 'start' | 'center' | 'end' | undefined => {
  if (anchor === undefined || anchor === AxisTitleAnchor.Auto) return undefined;
  if (typeof anchor === 'string') return anchor;
  return anchor.align;
};

const axisTitleAlignOf = (
  title: NonNullable<ReturnType<typeof axisTitleOf>>,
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

export const axisTitleTextStyleOf = (
  title: NonNullable<ReturnType<typeof axisTitleOf>>,
  tangent: readonly [number, number],
): GuideTextStyle => {
  const anchorAlign = axisTitleAlignOf(title, tangent);
  return { ...textStyleProps(title), ...(anchorAlign !== undefined ? { textAlign: anchorAlign } : {}) };
};

export type TickShapePlacement = {
  point: readonly [number, number];
  normal: readonly [number, number];
  tangent: readonly [number, number];
};

const axisTickShapeRefOf = (mark: AxisShapeTickMarkToken): IRNode['shape'] => {
  if (mark.kind === AxisTickMarkKind.Circle) return 'circle';
  if (mark.kind === AxisTickMarkKind.Square) return 'rectangle';
  if (mark.kind === AxisTickMarkKind.Triangle) return { type: 'polygon', params: { sides: 3 } };
  if (mark.kind === AxisTickMarkKind.Diamond) return 'diamond';

  return 'shape' in mark ? mark.shape : 'rectangle';
};

const axisTickShapeRotationOf = (mark: AxisShapeTickMarkToken, placement: TickShapePlacement): number | undefined => {
  const base = (() => {
    if (mark.orientation === AxisTickShapeOrientation.Outward) return angleOf(placement.normal);
    if (mark.orientation === AxisTickShapeOrientation.Inward) return angleOf(placement.normal) + 180;
    if (mark.orientation === AxisTickShapeOrientation.Axis) return angleOf(placement.tangent);

    return 0;
  })();
  const rotate = base + (mark.rotate ?? 0);

  return rotate === 0 ? undefined : rotate;
};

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

export const axisTickLabelStyleOf = (guide: IRPlotAxisGuide): GuideTextStyle | false =>
  guide.tickLabels === false ? false : textStyleProps(guide.tickLabels);

export const axisTickLabelGapOf = (guide: IRPlotAxisGuide): number =>
  guide.tickLabels !== false ? (guide.tickLabels?.gap ?? DEFAULT_AXIS_LABEL_GAP) : DEFAULT_AXIS_LABEL_GAP;

type AxisGridToken = Exclude<NonNullable<IRPlotAxisGuide['grid']>, boolean>;

type AxisMinorGridToken = Exclude<NonNullable<AxisGridToken['minor']>, false>;

type AxisGridTickOptions = Pick<AxisGridToken, 'ticks' | 'density' | 'includeDomain' | 'bandPosition'>;

export const axisGridTokenOf = (guide: IRPlotAxisGuide): AxisGridToken | undefined =>
  typeof guide.grid === 'object' ? guide.grid : undefined;

export const axisMinorGridTokenOf = (grid: AxisGridToken | undefined): AxisMinorGridToken | undefined =>
  grid?.minor !== undefined && grid.minor !== false ? grid.minor : undefined;

export const axisGridStyleOf = (grid: AxisGridToken | AxisMinorGridToken | undefined): GuidePathStyle | undefined =>
  grid === undefined ? undefined : lineStyleProps(grid);

export const gridCoordinateOf = (
  scale: PositionScale,
  value: IRDataScalarValue,
  bandPosition: number | undefined,
): number => {
  const coordinate = scale.coordinate(value);
  if (!Number.isFinite(coordinate) || !Number.isFinite(scale.bandwidth) || scale.bandwidth <= 0) return coordinate;
  return coordinate + ((bandPosition ?? 0.5) - 0.5) * scale.bandwidth;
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
