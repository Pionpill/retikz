import type { BoundsInsets, BoundsRect, Position } from '@retikz/math';

import type {
  AnyCoordinateDefinition,
  Cell,
  CellGeometry,
  CoordinateDefinition,
  CoordinateFrame,
  DimensionRole,
  GuideContext,
  LoweredGuide,
  PositionScale,
  TickSet,
} from '../../../../contract';
import { cellInterval } from '../../../../contract';
import type {
  Cartesian1DOrientationType,
  IRPlotCartesian1DCoordinate,
  IRPlotCoordinate,
  IRPlotScaleOperation,
} from '../../../../schemas';
import {
  AxisPlacementKind,
  BuiltinPlotCoordinate,
  BuiltinPlotScale,
  Cartesian1DOrientation,
  Cartesian1DSchema,
  Cartesian2DSchema,
} from '../../../../schemas';
import { assertUniqueAxisPlacement } from '../../_shared';
import { guideOverflowOf, addMarginReserve } from './guide-bounds';
import { layoutPlotArea } from './layout';

type Cartesian2DCoordinate = Extract<IRPlotCoordinate, { type: typeof BuiltinPlotCoordinate.Cartesian2D }>;

/** 空刻度集：某维度无 axis 时给 GuideContext 的占位 */
const EMPTY_TICKS: TickSet = { values: [], labels: [] };

/** tick label 视觉外延反馈到 plotArea 的最大收敛轮数 */
const MAX_GUIDE_LAYOUT_PASSES = 3;

/** 仅连续数值 scale 的显式 range 会阻止坐标系把 range 收敛到 plotArea（自定义 type 无内置 range 语义、按可收敛处理） */
const hasExplicitContinuousRange = (def: IRPlotScaleOperation): boolean =>
  (def.type === BuiltinPlotScale.Linear ||
    def.type === BuiltinPlotScale.Log ||
    def.type === BuiltinPlotScale.Pow ||
    def.type === BuiltinPlotScale.Sqrt ||
    def.type === BuiltinPlotScale.Symlog ||
    def.type === BuiltinPlotScale.Radial) &&
  'range' in def &&
  def.range !== undefined;

/**
 * 二维笛卡尔运行时坐标帧
 * @description 封装水平 `x` 与垂直 `y` 位置比例尺、点投影及轴对齐矩形单元投影能力
 */
export type CartesianCoordinateFrame = {
  /** 判别字段：二维笛卡尔坐标系 */
  type: typeof BuiltinPlotCoordinate.Cartesian2D;
  /** 位置角色顺序（`['x', 'y']`） */
  roles: ReadonlyArray<DimensionRole>;
  /** 水平 `x` 位置比例尺 */
  primary: PositionScale;
  /** 垂直 `y` 位置比例尺 */
  secondary: PositionScale;
  /** 按通用坐标契约暴露各角色的位置比例尺 */
  roleScales: Partial<Record<DimensionRole, PositionScale>>;
  /** 将 `(x, y)` 原始值投影为屏幕坐标；任一结果非有限时返回 `null` */
  project: (primaryValue: unknown, secondaryValue: unknown) => Position | null;
  /** 按 `[x, y]` 顺序投影角色值；任一结果非有限时返回 `null` */
  projectRoles: (values: ReadonlyArray<unknown>) => Position | null;
  /** 将原始 `x`、`y` 值映射为比例尺输出值 */
  mapRoles: (values: ReadonlyArray<unknown>) => ReadonlyArray<number> | null;
  /** 将已映射的 `x`、`y` 数值直接转换为屏幕坐标 */
  projectMappedRoles: (values: ReadonlyArray<number>) => Position | null;
  /** 直角坐标线段投影 */
  projectSegment: NonNullable<CoordinateFrame['projectSegment']>;
  /** 笛卡尔坐标系的角色空间边界约束度量 */
  placementBoundary: NonNullable<CoordinateFrame['placementBoundary']>;
  /** 映射后角色递增时的屏幕切向量 */
  tangentAt?: CoordinateFrame['tangentAt'];
  /** 将正交单元闭式投影为轴对齐矩形，中心为区间中点、宽高为区间跨度 */
  projectCell: (cell: Cell) => CellGeometry;
};

/**
 * 创建二维笛卡尔运行时坐标帧
 * @param primary `x` 角色的位置比例尺
 * @param secondary `y` 角色的位置比例尺
 * @returns 具备点投影与轴对齐矩形单元投影能力的二维笛卡尔坐标帧
 */
export const createCartesianCoordinate = (
  primary: PositionScale,
  secondary: PositionScale,
): CartesianCoordinateFrame => {
  const mapRoles = (values: ReadonlyArray<unknown>): ReadonlyArray<number> | null => {
    const x = primary.coordinate(values[0]);
    const y = secondary.coordinate(values[1]);
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
  };

  const projectMappedRoles = (values: ReadonlyArray<number>): Position | null => {
    const x = values[0];
    const y = values[1];
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
  };

  const project = (primaryValue: unknown, secondaryValue: unknown): Position | null => {
    const mapped = mapRoles([primaryValue, secondaryValue]);
    return mapped === null ? null : projectMappedRoles(mapped);
  };

  return {
    type: BuiltinPlotCoordinate.Cartesian2D,
    roles: ['x', 'y'],
    primary,
    secondary,
    roleScales: { x: primary, y: secondary },
    project,
    projectRoles: values => project(values[0], values[1]),
    mapRoles,
    projectMappedRoles,
    projectSegment: (from, to) => {
      const start = projectMappedRoles(from);
      const end = projectMappedRoles(to);
      return start && end ? [start, end] : null;
    },
    tangentAt: role => (role === 'x' ? [1, 0] : role === 'y' ? [0, 1] : null),
    placementBoundary: {
      isCyclic: () => false,
      unitNormal: role => (role === 'x' ? [1, 0] : role === 'y' ? [0, 1] : null),
      glyphExtentInRoleUnits: (role, _mappedRoles, screenExtent) =>
        role === 'x' || role === 'y' ? screenExtent : null,
    },
    projectCell: cell => {
      const [px0, px1] = cellInterval(cell, 'x');
      const [sy0, sy1] = cellInterval(cell, 'y');

      return {
        kind: 'rect',
        position: [(px0 + px1) / 2, (sy0 + sy1) / 2],
        width: Math.abs(px1 - px0),
        height: Math.abs(sy1 - sy0),
      };
    },
  };
};

/**
 * 一维笛卡尔运行时坐标帧
 * @description 使用单一位置比例尺沿水平或垂直方向投影，另一屏幕维度固定在基线位置
 */
export type Cartesian1DCoordinateFrame = {
  /** 判别字段：一维笛卡尔直线坐标系 */
  type: typeof BuiltinPlotCoordinate.Cartesian1D;
  /** 一维坐标帧不支持绘图区背景、边框和区域锚点 */
  supportsPlotArea: false;
  /** 位置角色顺序（单通道 `['x']`） */
  roles: ReadonlyArray<DimensionRole>;
  /** 轴向：`horizontal` 沿水平 `x` 轴，`vertical` 沿垂直 `y` 轴 */
  orientation: Cartesian1DOrientationType;
  /** 固定基线坐标（水平时为屏幕 `y`，垂直时为屏幕 `x`） */
  baseline: number;
  /** 单一位置比例尺 */
  primary: PositionScale;
  /** 按通用坐标契约暴露 `x` 角色的位置比例尺 */
  roleScales: Partial<Record<DimensionRole, PositionScale>>;
  /** 二元投影便捷方法，忽略第二参数并委托 `projectRoles` */
  project: (primaryValue: unknown, secondaryValue: unknown) => Position | null;
  /** 将单元素 `[value]` 投影到水平 `[scale(v), baseline]` 或垂直 `[baseline, scale(v)]`；非有限时返回 `null` */
  projectRoles: (values: ReadonlyArray<unknown>) => Position | null;
  /** 将原始 `x` 值映射为比例尺输出值 */
  mapRoles: (values: ReadonlyArray<unknown>) => ReadonlyArray<number> | null;
  /** 将已映射的 `x` 数值投影到水平或垂直屏幕轴 */
  projectMappedRoles: (values: ReadonlyArray<number>) => Position | null;
  /** 直角坐标线段投影 */
  projectSegment: NonNullable<CoordinateFrame['projectSegment']>;
  /** 一维笛卡尔坐标系的角色空间边界约束度量 */
  placementBoundary: NonNullable<CoordinateFrame['placementBoundary']>;
  /** 映射后角色递增时的屏幕切向量 */
  tangentAt?: CoordinateFrame['tangentAt'];
};

/**
 * 创建一维笛卡尔运行时坐标帧
 * @description 一维坐标系无二维面积单元语义，因此不提供 `projectCell`
 * @param scale 单一位置比例尺
 * @param orientation 直线轴向（`horizontal` 或 `vertical`）
 * @param baseline 另一屏幕维度固定的基线坐标
 * @returns 一维笛卡尔运行时坐标帧
 */
export const createCartesian1DCoordinate = (
  scale: PositionScale,
  orientation: Cartesian1DOrientationType,
  baseline: number,
): Cartesian1DCoordinateFrame => {
  const mapRoles = (values: ReadonlyArray<unknown>): ReadonlyArray<number> | null => {
    const position = scale.coordinate(values[0]);
    return Number.isFinite(position) ? [position] : null;
  };

  const projectMappedRoles = (values: ReadonlyArray<number>): Position | null => {
    const position = values[0];
    if (!Number.isFinite(position)) return null;
    return orientation === Cartesian1DOrientation.Horizontal ? [position, baseline] : [baseline, position];
  };

  const projectRoles = (values: ReadonlyArray<unknown>): Position | null => {
    const mapped = mapRoles(values);
    return mapped === null ? null : projectMappedRoles(mapped);
  };

  return {
    type: BuiltinPlotCoordinate.Cartesian1D,
    supportsPlotArea: false,
    roles: ['x'],
    orientation,
    baseline,
    primary: scale,
    roleScales: { x: scale },
    project: primaryValue => projectRoles([primaryValue]),
    projectRoles,
    mapRoles,
    projectMappedRoles,
    projectSegment: (from, to) => {
      const start = projectMappedRoles(from);
      const end = projectMappedRoles(to);
      return start && end ? [start, end] : null;
    },
    tangentAt: role => (role !== 'x' ? null : orientation === Cartesian1DOrientation.Horizontal ? [1, 0] : [0, 1]),
    placementBoundary: {
      isCyclic: () => false,
      unitNormal: role => (role !== 'x' ? null : orientation === Cartesian1DOrientation.Horizontal ? [1, 0] : [0, 1]),
      glyphExtentInRoleUnits: (role, _mappedRoles, screenExtent) => (role === 'x' ? screenExtent : null),
    },
  };
};

const cartesian2DCoordinateDefinition: CoordinateDefinition<Cartesian2DCoordinate> = {
  domainPadding: { roles: ['x', 'y'] },
  schema: Cartesian2DSchema,
  roles: ['x', 'y'],
  resolve: (coordinate, ctx) => {
    const xValues = ctx.collectPositionValues('x', { axis: 'primary' });
    const yValues = ctx.collectPositionValues('y', { axis: 'secondary', includeBaseline: true });
    const xScaleDef = ctx.resolveScaleForRole('x', coordinate.x, xValues);
    const yScaleDef = ctx.resolveScaleForRole('y', coordinate.y, yValues);
    ctx.assertBaselineScaleCompatible(yScaleDef.type, ctx.marks, 'y');

    const xScale = ctx.buildPositionScale(xScaleDef, xValues, [0, ctx.width]);
    const yScale = ctx.buildPositionScale(yScaleDef, yValues, [ctx.height, 0]);

    assertUniqueAxisPlacement(ctx.axisGuides);
    const xAxis = ctx.axisGuides.find(guide => guide.dimension === 'x');
    const yAxis = ctx.axisGuides.find(guide => guide.dimension === 'y');
    const xTicks: TickSet | undefined = xAxis
      ? (ctx.collectAxisTicks('x') ?? ctx.resolveGuideTicks(xScale, xAxis.ticks, xAxis.tickLabels || undefined))
      : undefined;
    const yTicks: TickSet | undefined = yAxis
      ? (ctx.collectAxisTicks('y') ?? ctx.resolveGuideTicks(yScale, yAxis.ticks, yAxis.tickLabels || undefined))
      : undefined;
    const layoutXTicks = xAxis
      ? ctx.resolveVisibleGuideTicks(xTicks ?? EMPTY_TICKS, xAxis.ticks, value => xScale.coordinate(value))
      : undefined;
    const layoutYTicks = yAxis
      ? ctx.resolveVisibleGuideTicks(yTicks ?? EMPTY_TICKS, yAxis.ticks, value => yScale.coordinate(value))
      : undefined;

    let plotArea: BoundsRect = { x: 0, y: 0, width: ctx.width, height: ctx.height };
    let lowered: Array<LoweredGuide> = [];
    let guideReserve: BoundsInsets = { top: 0, right: 0, bottom: 0, left: 0 };

    for (let pass = 0; pass < MAX_GUIDE_LAYOUT_PASSES; pass += 1) {
      const computed = layoutPlotArea({
        size: { width: ctx.width, height: ctx.height },
        axes: ctx.axisGuides.map(guide => ({
          guide,
          ticks: (guide.dimension === 'x' ? layoutXTicks : layoutYTicks) ?? EMPTY_TICKS,
        })),
        text: { fontSize: ctx.fontSize, measure: ctx.textMeasurer },
        reserve: addMarginReserve(ctx.legendReserve, addMarginReserve(ctx.layoutReserve, guideReserve)),
        margin: ctx.margin,
      });
      plotArea = ctx.plotAreaOverride ?? computed.plotArea;

      if (!hasExplicitContinuousRange(xScaleDef)) xScale.setRange([plotArea.x, plotArea.x + plotArea.width]);
      if (!hasExplicitContinuousRange(yScaleDef)) yScale.setRange([plotArea.y + plotArea.height, plotArea.y]);
      const layoutXRange = xScale.range();
      const layoutYRange = yScale.range();
      const xRangeOverride = ctx.roleRangeOverrides?.x;
      const yRangeOverride = ctx.roleRangeOverrides?.y;
      if (xRangeOverride !== undefined) xScale.setRange([xRangeOverride[0], xRangeOverride[1]]);
      if (yRangeOverride !== undefined) yScale.setRange([yRangeOverride[0], yRangeOverride[1]]);

      const visibleXTicks = xAxis
        ? ctx.resolveVisibleGuideTicks(xTicks ?? EMPTY_TICKS, xAxis.ticks, value => xScale.coordinate(value))
        : undefined;
      const visibleYTicks = yAxis
        ? ctx.resolveVisibleGuideTicks(yTicks ?? EMPTY_TICKS, yAxis.ticks, value => yScale.coordinate(value))
        : undefined;

      const [xRangeStart, xRangeEnd] =
        ctx.guideRoleRangeOverrides === undefined ? xScale.range() : (ctx.guideRoleRangeOverrides.x ?? layoutXRange);
      const [yRangeStart, yRangeEnd] =
        ctx.guideRoleRangeOverrides === undefined ? yScale.range() : (ctx.guideRoleRangeOverrides.y ?? layoutYRange);
      const guideFrame: BoundsRect = {
        x: Math.min(xRangeStart, xRangeEnd),
        y: Math.min(yRangeStart, yRangeEnd),
        width: Math.abs(xRangeEnd - xRangeStart),
        height: Math.abs(yRangeEnd - yRangeStart),
      };
      const guideContext: GuideContext = {
        textMeasurer: ctx.textMeasurer,
        plotArea: guideFrame,
        projectX: xScale,
        projectY: yScale,
        xTicks: visibleXTicks ?? EMPTY_TICKS,
        yTicks: visibleYTicks ?? EMPTY_TICKS,
        fontSize: ctx.fontSize,
        labelGap: ctx.labelGap,
      };

      lowered = ctx.axisGuides.map(guide => ctx.lowerGuide(guide, guideContext, ctx.provenance));
      if (ctx.plotAreaOverride !== undefined) break;

      const tickLabelsByGuide = ctx.axisGuides.map(guide =>
        guide.placement?.kind === AxisPlacementKind.Origin
          ? new Set<string>()
          : new Set(guide.dimension === 'x' ? visibleXTicks?.labels : visibleYTicks?.labels),
      );
      const overflow = guideOverflowOf(
        lowered,
        tickLabelsByGuide,
        ctx.width,
        ctx.height,
        ctx.fontSize,
        ctx.textMeasurer,
      );
      if (Object.values(overflow).every(value => value <= 1e-6)) break;
      guideReserve = addMarginReserve(guideReserve, overflow);
    }

    const frame = createCartesianCoordinate(xScale, yScale);

    return {
      frame,
      plotArea,
      gridLayers: lowered.flatMap(layer => (layer.gridLayer ? [layer.gridLayer] : [])),
      axisLayers: lowered.flatMap(layer => (layer.axisLayer ? [layer.axisLayer] : [])),
    };
  },
};

const cartesian1DCoordinateDefinition: CoordinateDefinition<IRPlotCartesian1DCoordinate> = {
  schema: Cartesian1DSchema,
  roles: ['x'],
  resolve: (coordinate, ctx) => {
    const orientation = coordinate.orientation ?? Cartesian1DOrientation.Horizontal;
    const horizontal = orientation === Cartesian1DOrientation.Horizontal;
    const values = ctx.collectPositionValues('x', { axis: 'primary' });
    const scaleDef = ctx.resolveScaleForRole('x', coordinate.x, values);

    assertUniqueAxisPlacement(ctx.axisGuides);
    const axis = ctx.axisGuides.find(guide => guide.dimension === 'x');

    const provisional: [number, number] = horizontal ? [0, ctx.width] : [ctx.height, 0];
    const scale = ctx.buildPositionScale(scaleDef, values, provisional);
    const ticks: TickSet | undefined = axis
      ? (ctx.collectAxisTicks('x') ?? ctx.resolveGuideTicks(scale, axis.ticks, axis.tickLabels || undefined))
      : undefined;
    const layoutTicks = axis
      ? ctx.resolveVisibleGuideTicks(ticks ?? EMPTY_TICKS, axis.ticks, value => scale.coordinate(value))
      : undefined;
    const computed = layoutPlotArea({
      size: { width: ctx.width, height: ctx.height },
      // 一维轴按屏幕方向参与基础占位，保留其使用缺省标签样式的测量语义
      axes: axis
        ? [
            {
              guide: { ...axis, dimension: horizontal ? 'x' : 'y', tickLabels: undefined },
              ticks: layoutTicks ?? EMPTY_TICKS,
            },
          ]
        : [],
      text: { fontSize: ctx.fontSize, measure: ctx.textMeasurer },
      reserve: addMarginReserve(ctx.legendReserve, ctx.layoutReserve),
      margin: ctx.margin,
    });
    const plotArea = ctx.plotAreaOverride ?? computed.plotArea;
    if (horizontal) scale.setRange([plotArea.x, plotArea.x + plotArea.width]);
    else scale.setRange([plotArea.y + plotArea.height, plotArea.y]);
    const rangeOverride = ctx.roleRangeOverrides?.x;
    if (rangeOverride !== undefined) scale.setRange([rangeOverride[0], rangeOverride[1]]);
    const baseline = horizontal ? plotArea.y + plotArea.height : plotArea.x;
    const frame = createCartesian1DCoordinate(scale, orientation, baseline);
    const visibleTicks = axis
      ? ctx.resolveVisibleGuideTicks(ticks ?? EMPTY_TICKS, axis.ticks, value => scale.coordinate(value))
      : undefined;

    const guideContext: GuideContext = {
      textMeasurer: ctx.textMeasurer,
      plotArea,
      projectX: scale,
      projectY: scale,
      xTicks: horizontal ? (visibleTicks ?? EMPTY_TICKS) : EMPTY_TICKS,
      yTicks: horizontal ? EMPTY_TICKS : (visibleTicks ?? EMPTY_TICKS),
      fontSize: ctx.fontSize,
      labelGap: ctx.labelGap,
      axisOrientation: horizontal ? 'horizontal' : 'vertical',
    };
    const lowered = ctx.axisGuides.map(guide => ctx.lowerGuide(guide, guideContext, ctx.provenance));

    return {
      frame,
      plotArea,
      gridLayers: [],
      axisLayers: lowered.flatMap(layer => (layer.axisLayer ? [layer.axisLayer] : [])),
    };
  },
};

/** 笛卡尔内置坐标系 definitions */
export const CARTESIAN_COORDINATES: ReadonlyArray<AnyCoordinateDefinition> = [
  cartesian2DCoordinateDefinition,
  cartesian1DCoordinateDefinition,
] as ReadonlyArray<AnyCoordinateDefinition>;
