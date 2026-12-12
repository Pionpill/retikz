import type { IRChild, IRCoordinate, IRNodeLabel, IRPath, IRScope, IRStep } from '@retikz/core';
import { mergeGraphicStyle } from '@retikz/core';
import type { DataRecord } from '@retikz/data';
import { compareRowsByFieldPath, inferCategoryDomain, resolveFieldPath } from '@retikz/data';

import type {
  ChannelValueResolver,
  CoordinateFrame,
  FieldCollector,
  MarkChannels,
  MarkLoweringContext,
  MarkProvenance,
} from '../../../contract';
import { seriesPathMeta, slug, channelField } from '../../../contract';
import { RetikzPlotError } from '../../../error';
import type { IRPlotMark, IRPlotPathClosure, IRPlotPathMark } from '../../../schemas';
import {
  PathClosureKind,
  PathCurve,
  PathMarkSchema,
  BuiltinPlotMark,
  PlotPathConnectNullsStyleSchema,
} from '../../../schemas';
import type { PolarVertex } from '../../coordinate';
import {
  densifyPolarSegments,
  isCartesianCoordinateFrame,
  isGenericCoordinateFrame,
  isPolarCoordinateFrame,
} from '../../coordinate';
import type { MarkPaint } from '../_shared';
import {
  applyPathChannelDeliveries,
  attachMarkLayer,
  channelDefaultOf,
  channelValueOf,
  collectCommonEncodingFields,
  collectPathChannelFields,
  DEFAULT_FILL,
  failLoudMessage,
  LINE_STROKE_WIDTH,
  pathChannelKinds,
  resolveGeometryMarkLabels,
  roleAnchor,
  roleValue,
  mapMarkRoles,
  mappedRoleValue,
} from '../_shared';
import type { MarkDefinition } from '../types';
import { pointsToCurveSteps } from './path-curve';
import { lowerPathInstances } from './path-instances';

/**
 * 读取路径图元单行数据的 `[x, y]` 位置通道原始值
 * @param mark 路径图元声明
 * @param row 当前数据行
 * @returns 由 `x` 与 `y` 原始值组成的二元组
 */
export const resolveRolePosition = (mark: IRPlotPathMark, row: DataRecord): [unknown, unknown] => [
  roleValue(mark, 'x', row),
  roleValue(mark, 'y', row),
];

/** 解析当前坐标帧下生效的曲线类型；极坐标下将不支持的单调曲线回落为 `linear` */
const effectivePathCurve = (curve: PathCurve | undefined, frame: CoordinateFrame): PathCurve => {
  if (isPolarCoordinateFrame(frame) && (curve === PathCurve.MonotoneX || curve === PathCurve.MonotoneY)) {
    return PathCurve.Linear;
  }

  return curve ?? PathCurve.Linear;
};

/**
 * 按指定排序字段稳定排序数据行；未指定 `order` 时原样返回原数组
 * @param rows 待排序的数据行列表
 * @param order 排序字段路径；省略时保持输入顺序
 * @returns 排序后的新数组或原数组
 */
export const orderRows = (rows: Array<DataRecord>, order: string | undefined): Array<DataRecord> =>
  order ? [...rows].sort((a, b) => compareRowsByFieldPath(a, b, order)) : rows;

/**
 * 将有序数据行投影为路径上沿的屏幕坐标点序列
 * @description 极坐标连续插值模式下沿 `[theta, radius]` 段内采样成弧；其他模式直接投影各行顶点
 * @param mark 路径图元声明
 * @param ordered 已按连接顺序排列的数据行
 * @param frame 当前运行时坐标帧
 * @param closed 是否按闭合轨迹处理首尾衔接
 * @returns 有效投影后的屏幕坐标点列表
 */
export const buildOutlinePoints = (
  mark: IRPlotPathMark,
  ordered: Array<DataRecord>,
  frame: CoordinateFrame,
  closed: boolean,
): Array<[number, number]> => {
  if (isPolarCoordinateFrame(frame) && (mark.properties?.interpolation ?? frame.interpolation) === 'polar') {
    const vertices = ordered
      .map(row => {
        const mapped = mapMarkRoles(mark, resolveRolePosition(mark, row), frame);
        return mapped === null ? null : { theta: mapped[0], radius: mapped[1] };
      })
      .filter((vertex): vertex is PolarVertex => vertex !== null);
    return densifyPolarSegments(frame, vertices, { closed });
  }

  return ordered.map(row => roleAnchor(mark, row, frame)).filter((point): point is [number, number] => point !== null);
};

const ZERO_BASELINE = 0;

const pathDefaultBaseline = (frame: CoordinateFrame): number => {
  if (!isCartesianCoordinateFrame(frame) && !isPolarCoordinateFrame(frame)) return ZERO_BASELINE;

  const numericDomain = frame.secondary
    .domain()
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  if (numericDomain.length < 2) return ZERO_BASELINE;

  const min = Math.min(...numericDomain);
  const max = Math.max(...numericDomain);
  if (min <= ZERO_BASELINE && max >= ZERO_BASELINE) return ZERO_BASELINE;

  return Math.abs(min - ZERO_BASELINE) <= Math.abs(max - ZERO_BASELINE) ? min : max;
};

const pathClosureOf = (mark: IRPlotPathMark): IRPlotPathClosure | undefined => mark.properties?.closure;

type PathRowSegment = Array<DataRecord>;

type PathStepSegment = { rows: PathRowSegment; steps: Array<IRStep>; bridgesNulls?: boolean };

const projectableTopPoint = (mark: IRPlotPathMark, row: DataRecord, frame: CoordinateFrame): boolean =>
  roleAnchor(mark, row, frame) !== null;

/** 闭合基线仅替换次轴，主轴仍使用相同的字段或最终边缘映射 */
const projectBaselinePoint = (
  mark: IRPlotPathMark,
  row: DataRecord,
  frame: CoordinateFrame,
  baseline: unknown,
): [number, number] | null => {
  if (!isCartesianCoordinateFrame(frame) && !isPolarCoordinateFrame(frame)) return null;
  const mapped = [mappedRoleValue(mark, 'x', row, frame.primary), frame.secondary.coordinate(baseline)];
  return mapped.every(Number.isFinite) ? frame.projectMappedRoles(mapped) : null;
};

/** 读取堆叠闭合所需的逐行基线字段 */
export const pathBaselineField = (mark: IRPlotPathMark): string => {
  const field = mark.encodings.closure?.baseline;
  if (field === undefined) throw new RetikzPlotError('Stack path closure requires encodings.closure.baseline');
  return field;
};

const projectableClosurePoint = (
  mark: IRPlotPathMark,
  row: DataRecord,
  frame: CoordinateFrame,
  closure: IRPlotPathClosure,
): boolean => {
  if (!projectableTopPoint(mark, row, frame)) return false;

  if (closure.kind === PathClosureKind.Baseline)
    return projectBaselinePoint(mark, row, frame, closure.baseline ?? pathDefaultBaseline(frame)) !== null;
  if (closure.kind === PathClosureKind.Stack)
    return projectBaselinePoint(mark, row, frame, resolveFieldPath(row, pathBaselineField(mark))) !== null;

  return true;
};

const splitRowsByProjectability = (
  rows: Array<DataRecord>,
  projectable: (row: DataRecord) => boolean,
  connectNulls: boolean,
): Array<PathRowSegment> => {
  if (connectNulls) {
    const segment = rows.filter(projectable);
    return segment.length > 0 ? [segment] : [];
  }

  const segments: Array<PathRowSegment> = [];
  let current: PathRowSegment = [];

  for (const row of rows) {
    if (projectable(row)) {
      current.push(row);
    } else if (current.length > 0) {
      segments.push(current);
      current = [];
    }
  }

  if (current.length > 0) segments.push(current);

  return segments;
};

const pathRowSegments = (
  mark: IRPlotPathMark,
  rows: Array<DataRecord>,
  frame: CoordinateFrame,
  closure: IRPlotPathClosure | undefined,
): Array<PathRowSegment> => {
  const ordered = orderRows(rows, mark.encodings.order);
  const connectNulls = mark.properties?.connectNulls !== undefined && mark.properties.connectNulls !== false;
  const projectable = (row: DataRecord): boolean =>
    closure === undefined ? projectableTopPoint(mark, row, frame) : projectableClosurePoint(mark, row, frame, closure);

  return splitRowsByProjectability(ordered, projectable, connectNulls);
};

const buildConstantBaselinePoints = (
  mark: IRPlotPathMark,
  ordered: Array<DataRecord>,
  frame: CoordinateFrame,
  baseline: number,
): Array<[number, number]> =>
  ordered
    .map(row => projectBaselinePoint(mark, row, frame, baseline))
    .filter((point): point is [number, number] => point !== null)
    .reverse();

const buildStackBaselinePoints = (
  mark: IRPlotPathMark,
  ordered: Array<DataRecord>,
  frame: CoordinateFrame,
  baselineField: string,
): Array<[number, number]> =>
  ordered
    .map(row => projectBaselinePoint(mark, row, frame, resolveFieldPath(row, baselineField)))
    .filter((point): point is [number, number] => point !== null)
    .reverse();

const buildClosureReturnPoints = (
  mark: IRPlotPathMark,
  ordered: Array<DataRecord>,
  frame: CoordinateFrame,
  closure: IRPlotPathClosure,
): Array<[number, number]> => {
  if (closure.kind === PathClosureKind.Baseline) {
    return buildConstantBaselinePoints(mark, ordered, frame, closure.baseline ?? pathDefaultBaseline(frame));
  }

  if (closure.kind === PathClosureKind.Stack) {
    return buildStackBaselinePoints(mark, ordered, frame, pathBaselineField(mark));
  }

  return [];
};

const buildLineStepSegments = (
  mark: IRPlotPathMark,
  rows: Array<DataRecord>,
  frame: CoordinateFrame,
  closed: boolean,
): Array<PathStepSegment> => {
  const connectNulls = mark.properties?.connectNulls !== undefined && mark.properties.connectNulls !== false;
  if (!closed && connectNulls) {
    const runs = splitRowsByProjectability(
      orderRows(rows, mark.encodings.order),
      row => projectableTopPoint(mark, row, frame),
      false,
    );
    const segments: Array<PathStepSegment> = [];

    for (const [index, run] of runs.entries()) {
      if (index > 0) {
        const previous = runs[index - 1];
        const bridgeRows = [previous[previous.length - 1], run[0]];
        const steps = pointsToCurveSteps(
          buildOutlinePoints(mark, bridgeRows, frame, false),
          false,
          effectivePathCurve(mark.properties?.curve, frame),
        );
        if (steps !== null) segments.push({ rows: bridgeRows, steps, bridgesNulls: true });
      }

      const steps = pointsToCurveSteps(
        buildOutlinePoints(mark, run, frame, false),
        false,
        effectivePathCurve(mark.properties?.curve, frame),
      );
      if (steps !== null) segments.push({ rows: run, steps });
    }

    return segments;
  }

  return pathRowSegments(mark, rows, frame, undefined).flatMap(segmentRows => {
    const steps = pointsToCurveSteps(
      buildOutlinePoints(mark, segmentRows, frame, closed),
      closed,
      effectivePathCurve(mark.properties?.curve, frame),
    );
    return steps === null ? [] : [{ rows: segmentRows, steps }];
  });
};

const defaultNullConnectionStyle = PlotPathConnectNullsStyleSchema.parse({});

/** 通道描边生效后，仅覆盖跨缺值连接段 */
const applyNullConnectionStyle = (path: IRPath, segment: PathStepSegment, mark: IRPlotPathMark): IRPath => {
  if (!segment.bridgesNulls) return path;
  const overrides =
    typeof mark.properties?.connectNulls === 'object' ? mark.properties.connectNulls : defaultNullConnectionStyle;
  const { strokeOpacity, ...styleOverrides } = { ...defaultNullConnectionStyle, ...overrides };
  return {
    ...path,
    style: mergeGraphicStyle(
      path.style,
      styleOverrides,
      strokeOpacity === undefined ? {} : { opacity: { stroke: strokeOpacity } },
    ),
  };
};

const returnCurveSteps = (points: ReadonlyArray<[number, number]>, curve: PathCurve): Array<IRStep> | null => {
  const steps = pointsToCurveSteps(points, false, curve);
  if (steps === null) return null;

  const [, ...rest] = steps;

  return [{ type: 'step', kind: 'line', to: points[0] }, ...rest];
};

const buildClosureStepSegment = (
  mark: IRPlotPathMark,
  segmentRows: PathRowSegment,
  frame: CoordinateFrame,
  closure: IRPlotPathClosure,
  closed: boolean,
): PathStepSegment | null => {
  if (closure.kind === PathClosureKind.Cycle) {
    const steps = pointsToCurveSteps(
      buildOutlinePoints(mark, segmentRows, frame, true),
      true,
      effectivePathCurve(mark.properties?.curve, frame),
    );
    return steps === null ? null : { rows: segmentRows, steps };
  }

  const top = buildOutlinePoints(mark, segmentRows, frame, closed);
  const bottom = buildClosureReturnPoints(mark, segmentRows, frame, closure);
  if (top.length < 2 || bottom.length < 2) return null;

  const topLoop = closed ? [...top, top[0]] : top;
  const bottomLoop = closed ? [bottom[bottom.length - 1], ...bottom] : bottom;
  const curve = effectivePathCurve(mark.properties?.curve, frame);
  const topSteps = pointsToCurveSteps(topLoop, false, curve);
  const bottomSteps = returnCurveSteps(bottomLoop, curve);
  if (!topSteps || !bottomSteps) return null;

  return {
    rows: segmentRows,
    steps: [...topSteps, ...bottomSteps, { type: 'step', kind: 'cycle' }],
  };
};

const buildClosureStepSegments = (
  mark: IRPlotPathMark,
  rows: Array<DataRecord>,
  frame: CoordinateFrame,
  closure: IRPlotPathClosure,
  closed: boolean,
): Array<PathStepSegment> =>
  pathRowSegments(mark, rows, frame, closure).flatMap(segmentRows => {
    const segment = buildClosureStepSegment(mark, segmentRows, frame, closure, closed);
    return segment === null ? [] : [segment];
  });

/** 多系列 series 拆分通用：每条 series 一个 Scope，内部承载一个或多个 Path segment */
export type SeriesPathBuilder = (seriesRows: Array<DataRecord>) => Array<PathStepSegment>;

/** path child 的可变形态（series 多段时按需补 segment id），直接复用 core IRPath 属性面 */
type IRPathChild = IRPath;

const pathMarkOptions = (mark: IRPlotPathMark): Partial<Pick<IRPath, 'marks' | 'arrow'>> => ({
  ...(mark.properties?.marks === undefined ? {} : { marks: mark.properties.marks }),
  ...(mark.properties?.arrow === undefined ? {} : { arrow: mark.properties.arrow }),
});

/**
 * 按系列字段拆分数据行，并为每个非空系列构造独立的 Core Scope 容器
 * @param mark 路径图元声明
 * @param rows 完整数据行列表
 * @param seriesField 用于分组的系列字段路径
 * @param buildSteps 将单个系列的数据行构造成路径步骤分段列表的回调
 * @param paintOf 计算单个分段填充与描边样式的回调
 * @param channels 已解析的图元通道集合
 * @param markProvenance 可选的图元来源追踪上下文
 * @returns 按系列顺序排列的 Core Scope 列表
 * @throws {RetikzPlotError} 当两个不同系列值规整后碰撞到同一个系列锚点 `id` 时抛出
 */
export const buildSeriesPathScopes = (
  mark: IRPlotPathMark,
  rows: Array<DataRecord>,
  seriesField: string,
  buildSteps: SeriesPathBuilder,
  paintOf: (seriesRows: Array<DataRecord>) => Partial<Pick<NonNullable<IRPath['style']>, 'fill' | 'stroke'>>,
  channels: MarkChannels,
  markProvenance: MarkProvenance | undefined,
): Array<IRScope> => {
  const seriesValues = inferCategoryDomain(rows.map(row => resolveFieldPath(row, seriesField)));
  const plotId = markProvenance?.context.plotId;
  const seenIds = markProvenance && plotId !== undefined ? new Map<string, unknown>() : undefined;
  const scopes: Array<IRScope> = [];

  for (const series of seriesValues) {
    const seriesRows = rows.filter(row => resolveFieldPath(row, seriesField) === series);
    const segments = buildSteps(seriesRows);
    const baseId = plotId === undefined ? undefined : `${plotId}.series.${slug(series)}`;
    if (baseId !== undefined && seenIds) {
      const prior = seenIds.get(baseId);
      if (prior !== undefined && prior !== series) {
        throw new RetikzPlotError(
          `plot: series values "${String(prior)}" and "${String(series)}" collide to the same series id "${baseId}"; series anchors must be unique`,
        );
      }

      seenIds.set(baseId, series);
    }

    const paths: Array<IRPath> = [];

    for (let index = 0; index < segments.length; index += 1) {
      const segment = segments[index];
      const row = segment.rows[0] ?? {};
      const label = resolveGeometryMarkLabels(
        mark.properties?.label,
        row,
        channelValueOf<IRNodeLabel['text']>(channels, 'label'),
        mark.encodings.label,
        channels,
      );
      const path: IRPathChild = applyPathChannelDeliveries(
        {
          type: 'path',
          ...pathMarkOptions(mark),
          style: paintOf(segment.rows),
          ...(label !== undefined ? { label } : {}),
          children: segment.steps,
        },
        mark,
        row,
        channels,
      );
      if (baseId !== undefined && segments.length > 1) {
        path.id = `${baseId}.segment.${index + 1}`;
      }

      paths.push(applyNullConnectionStyle(path, segment, mark));
    }

    if (paths.length === 0) continue;

    scopes.push({
      type: 'scope',
      ...(baseId !== undefined ? { id: baseId } : {}),
      ...(markProvenance ? { meta: seriesPathMeta(mark.type, markProvenance.markIndex, series) } : {}),
      children: paths,
    });
  }

  return scopes;
};

/**
 * 解析路径图元在当前通道与默认值下使用的填充或描边 paint
 * @param mark 图元声明
 * @param channels 已解析的图元通道集合
 * @param channel 需要解析的 paint 通道名（`'fill'` 或 `'stroke'`）
 * @param rows 当前分段数据行（取首行作为代表行求值）
 * @param fallback 未绑定通道且无默认值时的回退 paint
 * @returns 解析出的 paint 值或回退值
 */
export const markPaintOf = (
  mark: IRPlotMark,
  channels: MarkChannels,
  channel: 'fill' | 'stroke',
  rows: Array<DataRecord>,
  fallback?: MarkPaint,
): MarkPaint | undefined => {
  const resolver = channelValueOf<MarkPaint>(channels, channel);
  if (resolver !== undefined) return resolver(rows[0] ?? {});
  return channelDefaultOf<MarkPaint>(channels, channel) ?? fallback;
};

/**
 * 显式 series + color 字段并存时，校验 color 在每个 series 组内恒定（否则 fail-loud）
 */
const assertColorConstantWithinSeries = (rows: Array<DataRecord>, seriesField: string, colorField: string): void => {
  const colorsBySeries = new Map<unknown, Set<unknown>>();

  for (const row of rows) {
    const seriesValue = resolveFieldPath(row, seriesField);
    const colorValue = resolveFieldPath(row, colorField);
    const set = colorsBySeries.get(seriesValue) ?? new Set<unknown>();
    set.add(colorValue);
    colorsBySeries.set(seriesValue, set);
  }

  for (const [seriesValue, colors] of colorsBySeries) {
    if (colors.size > 1) {
      throw new RetikzPlotError(
        `plot: color field "${colorField}" is not constant within series "${String(seriesValue)}"; color must be constant per series, or split by color instead of setting series`,
      );
    }
  }
};

/**
 * 解析路径图元的有效系列分组字段
 * @description 显式 `encodings.series` 优先；省略时若存在 `encodings.color` 则隐式按颜色字段拆系列
 * @param mark 图元声明；非路径图元返回 `undefined`
 * @param rows 用于校验 `series` 与 `color` 一致性的数据行
 * @returns 生效的系列分组字段路径；不分系列时返回 `undefined`
 * @throws {RetikzPlotError} 当显式 `series` 与 `color` 并存且颜色在同一系列内不恒定时抛出
 */
export const pathSeriesField = (mark: IRPlotMark, rows: Array<DataRecord>): string | undefined => {
  if (mark.type !== BuiltinPlotMark.Path) return undefined;

  const colorField = mark.encodings.color === undefined ? undefined : channelField(mark.encodings.color);
  if (mark.encodings.series) {
    if (colorField && colorField !== mark.encodings.series)
      assertColorConstantWithinSeries(rows, mark.encodings.series, colorField);
    return mark.encodings.series;
  }

  return colorField;
};

/** 折线（path mark）：单线（常量 color → stroke）或多系列（series 拆多线、各取系列色）（坐标系无关） */
const lowerPath = (
  mark: IRPlotMark,
  rows: Array<DataRecord>,
  frame: CoordinateFrame,
  channels: MarkChannels,
  colorOf: ChannelValueResolver<string> | undefined,
  defaultColor: string | undefined,
  markProvenance: MarkProvenance | undefined,
): IRScope | null => {
  if (mark.type !== BuiltinPlotMark.Path) return null;
  if (mark.properties?.interpolation !== undefined && !isPolarCoordinateFrame(frame)) {
    throw new RetikzPlotError('plot: path interpolation override is only supported under polar2D');
  }

  const closure = pathClosureOf(mark);
  const closed = mark.properties?.closed ?? (mark.properties?.kind !== 'ribbon' && isPolarCoordinateFrame(frame));
  const seriesField = pathSeriesField(mark, rows);
  const defaultStroke = markPaintOf(mark, channels, 'stroke', rows, defaultColor ?? DEFAULT_FILL) ?? DEFAULT_FILL;
  const defaultFill = markPaintOf(mark, channels, 'fill', rows, undefined);
  const filled =
    rows.some(row => {
      const fill = markPaintOf(mark, channels, 'fill', [row], undefined);
      return fill !== undefined && fill !== 'none';
    }) ||
    (defaultFill !== undefined && defaultFill !== 'none');
  if (typeof mark.properties?.connectNulls === 'object' && (closed || closure !== undefined || filled)) {
    throw new RetikzPlotError('plot: connectNulls stroke configuration requires an open unfilled path');
  }

  const lineSegments = (segmentRows: Array<DataRecord>): Array<PathStepSegment> =>
    filled && !closed && !closure
      ? pathRowSegments(mark, segmentRows, frame, undefined).flatMap(run => {
          const steps = pointsToCurveSteps(
            buildOutlinePoints(mark, run, frame, false),
            false,
            effectivePathCurve(mark.properties?.curve, frame),
          );
          return steps === null ? [] : [{ rows: run, steps }];
        })
      : buildLineStepSegments(mark, segmentRows, frame, closed);
  if (seriesField) {
    const seriesScopes = buildSeriesPathScopes(
      mark,
      rows,
      seriesField,
      seriesRows =>
        closure ? buildClosureStepSegments(mark, seriesRows, frame, closure, closed) : lineSegments(seriesRows),
      seriesRows => {
        const fill = markPaintOf(mark, channels, 'fill', seriesRows, undefined);
        return {
          stroke:
            markPaintOf(mark, channels, 'stroke', seriesRows, colorOf?.(seriesRows[0]) ?? DEFAULT_FILL) ?? DEFAULT_FILL,
          ...(fill !== undefined ? { fill } : {}),
        };
      },
      channels,
      markProvenance,
    );
    return seriesScopes.length === 0
      ? null
      : {
          type: 'scope',
          children: seriesScopes,
          defaults: {
            path: {
              style: { strokeWidth: LINE_STROKE_WIDTH },
            },
          },
        };
  }

  const segments = closure ? buildClosureStepSegments(mark, rows, frame, closure, closed) : lineSegments(rows);
  if (segments.length === 0) return null;

  const stroke = defaultStroke;

  return {
    type: 'scope',
    children: segments.map(segment => {
      const row = segment.rows[0] ?? {};
      const fill = markPaintOf(mark, channels, 'fill', segment.rows);
      const label = resolveGeometryMarkLabels(
        mark.properties?.label,
        row,
        channelValueOf<IRNodeLabel['text']>(channels, 'label'),
        mark.encodings.label,
        channels,
      );

      return applyNullConnectionStyle(
        applyPathChannelDeliveries(
          {
            type: 'path',
            ...pathMarkOptions(mark),
            style: {
              ...(fill === undefined ? {} : { fill }),
              stroke: markPaintOf(
                mark,
                channels,
                'stroke',
                segment.rows,
                colorOf?.(row) ?? defaultColor ?? DEFAULT_FILL,
              ),
            },
            ...(label !== undefined ? { label } : {}),
            children: segment.steps,
          },
          mark,
          row,
          channels,
        ),
        segment,
        mark,
      );
    }),
    defaults: {
      path: {
        style: {
          ...(defaultFill !== undefined ? { fill: defaultFill } : {}),
          stroke,
          strokeWidth: LINE_STROKE_WIDTH,
        },
      },
    },
  };
};

/** 为 Path datum anchor 按当前 coordinate roles 投影稳定坐标 */
const pathAnchorCoordinates = (
  mark: IRPlotPathMark,
  rows: Array<DataRecord>,
  frame: CoordinateFrame,
  ctx: MarkLoweringContext | undefined,
): Array<IRCoordinate> => {
  if ((mark.properties?.anchorId === undefined && mark.encodings.anchorId === undefined) || ctx?.anchors === undefined)
    return [];

  const coordinates: Array<IRCoordinate> = [];
  const ordered = orderRows(rows, mark.encodings.order);

  for (let transformedIndex = 0; transformedIndex < ordered.length; transformedIndex += 1) {
    const row = ordered[transformedIndex];
    const position = roleAnchor(mark, row, frame);
    if (position === null) continue;

    const owner = {
      kind: 'row' as const,
      markType: mark.type,
      markId: mark.id,
      markIndex: ctx.markIndex,
      transformedIndex,
    };
    const identity = ctx.anchors.identify(
      mark.properties?.anchorId ?? {},
      { kind: 'row', row, transformedIndex },
      owner,
      mark.encodings.anchorId,
    );
    coordinates.push(ctx.anchors.coordinate(identity.id, position, owner));
    ctx.targets?.register(identity, owner, 'coordinate');
  }

  return coordinates;
};

/**
 * 将路径图元与数据行下沉为 Core IR 图层 Scope
 * @param mark 图元声明
 * @param rows 当前图元的数据行
 * @param frame 当前运行时坐标帧
 * @param channels 已解析的图元通道集合
 * @param ctx 图元下沉上下文
 * @returns 下沉生成的图元图层 Scope；无可绘制路径时返回 `null`
 * @throws {RetikzPlotError} 当坐标系不支持当前路径配置（如自定义坐标系下声明闭合路径）时抛出
 */
export const lowerPathLayer = (
  mark: IRPlotMark,
  rows: Array<DataRecord>,
  frame: CoordinateFrame,
  channels: MarkChannels,
  ctx: MarkLoweringContext | undefined,
): IRChild | null => {
  const supportsGenericOpenPath =
    isGenericCoordinateFrame(frame) &&
    mark.type === BuiltinPlotMark.Path &&
    mark.properties?.closure === undefined &&
    mark.properties?.closed !== true;
  if (!isCartesianCoordinateFrame(frame) && !isPolarCoordinateFrame(frame) && !supportsGenericOpenPath) {
    throw new RetikzPlotError(failLoudMessage(mark.type, frame.type));
  }

  const layer = lowerPath(
    mark,
    rows,
    frame,
    channels,
    channelValueOf<string>(channels, 'color'),
    channelDefaultOf<string>(channels, 'color'),
    ctx?.provenance,
  );
  if (layer === null || mark.type !== BuiltinPlotMark.Path) return layer;

  const coordinates = pathAnchorCoordinates(mark, rows, frame, ctx);
  const anchoredLayer = coordinates.length === 0 ? layer : { ...layer, children: [...coordinates, ...layer.children] };

  return attachMarkLayer(anchoredLayer, mark, ctx);
};

/** 收集 path mark 独有字段：连接顺序与 series 拆分 */
const collectPathMarkChannelFields = (mark: IRPlotPathMark, fields: FieldCollector): void => {
  fields.addFields(
    mark.encodings.order,
    mark.encodings.series,
    mark.properties?.closure?.kind === PathClosureKind.Stack ? mark.encodings.closure?.baseline : undefined,
  );
};

/** 内置 path mark definition */
export const pathMarkDefinition: MarkDefinition<IRPlotPathMark> = {
  schema: PathMarkSchema,
  labelHost: 'geometry',
  channelKinds: pathChannelKinds,
  collectFields: (mark, fields: FieldCollector) => {
    collectCommonEncodingFields(mark, fields);
    collectPathChannelFields(mark, fields);
    collectPathMarkChannelFields(mark, fields);
  },
  lower: (mark, input, frame, channels, context) => {
    if (mark.encodings.from !== undefined || mark.encodings.steps !== undefined)
      return lowerPathInstances(mark, input, frame, channels, context);
    if (input.kind === 'single') return null;
    return lowerPathLayer(mark, input.rows, frame, channels, context);
  },
};
