import type { IRNode, IRPath, IRScope } from '@retikz/core';
import type { IRDataScalarValue } from '@retikz/data';
import type { BoundsRect } from '@retikz/math';

import type { PositionScale, TickSet } from '../../contract';
import type { GuideContext, LoweredGuide, ProvenanceContext } from '../../contract';
import { RetikzPlotError } from '../../error';
import { defaultOriginAxisTickSideOf } from '../../providers';
import type { IRPlotAxisGuide } from '../../schemas';
import {
  AxisCardinalSide,
  AxisCrossingCorner,
  AxisCrossingLabelPolicy,
  AxisCrossingTickPolicy,
  AxisLineExtentTarget,
  AxisPlacementKind,
  AxisTickEndpointAffect,
} from '../../schemas';
import { DEFAULT_AXIS_LABEL_GAP, guideTextSourceProps } from '../../shared';
import type { Segment, AxisLineToken, AxisTicksToken, TickShapePlacement } from './axis-shared';
import {
  axisLineStyleOf,
  axisLineTokenOf,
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
  axisGridTokenOf,
  axisMinorGridTokenOf,
  axisGridStyleOf,
  gridCoordinateOf,
  resolveAxisGridCoordinates,
  filterOverlappingGridCoordinates,
  segmentsToPath,
  guideScopeProps,
} from './axis-shared';
import { rotatedLabelSizeOf, nodePointOf, layoutTickLabelNodes } from './tick-label';

/** 将显式启用的坐标轴端点转换为 Core 箭头 */
const axisLineArrowsOf = (guide: IRPlotAxisGuide): IRPath['arrow'] => {
  const source = axisLineTokenOf(guide)?.arrow;
  if (source === undefined) return undefined;
  const arrow: NonNullable<IRPath['arrow']> = {};
  if (source.negative !== undefined && source.negative !== false)
    arrow.start = source.negative === true ? {} : source.negative;
  if (source.positive !== undefined && source.positive !== false)
    arrow.end = source.positive === true ? {} : source.positive;
  return arrow;
};

type AxisCrossingToken = Exclude<NonNullable<IRPlotAxisGuide['crossing']>, false>;

type AxisTickEndpointPolicyToken = Exclude<NonNullable<AxisTicksToken['endpoint']>, false>;

type AxisGuideValue = IRDataScalarValue;

const axisCrossingTokenOf = (guide: IRPlotAxisGuide): AxisCrossingToken | undefined =>
  guide.crossing !== undefined && guide.crossing !== false ? guide.crossing : undefined;

const axisCrossingValueOf = (guide: IRPlotAxisGuide): AxisGuideValue | undefined => {
  const crossing = axisCrossingTokenOf(guide);
  return crossing === undefined ? undefined : (crossing.value ?? 0);
};

const axisGuideValuesEqual = (a: AxisGuideValue, b: AxisGuideValue): boolean =>
  typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-6 : String(a) === String(b);

const isCrossingTickValue = (guide: IRPlotAxisGuide, value: AxisGuideValue): boolean => {
  const crossingValue = axisCrossingValueOf(guide);
  return crossingValue !== undefined && axisGuideValuesEqual(crossingValue, value);
};

const shouldHideCrossingTickMark = (guide: IRPlotAxisGuide, value: AxisGuideValue): boolean =>
  axisCrossingTokenOf(guide)?.tick === AxisCrossingTickPolicy.Hide && isCrossingTickValue(guide, value);

const shouldHideCrossingTickLabel = (guide: IRPlotAxisGuide, value: AxisGuideValue): boolean =>
  axisCrossingTokenOf(guide)?.label === AxisCrossingLabelPolicy.Hide && isCrossingTickValue(guide, value);

const shouldUseCrossingCornerLabel = (guide: IRPlotAxisGuide, value: AxisGuideValue): boolean =>
  axisCrossingTokenOf(guide)?.label === AxisCrossingLabelPolicy.Corner && isCrossingTickValue(guide, value);

const crossingCornerVectorOf = (corner: AxisCrossingToken['corner']): readonly [number, number] => {
  if (corner === AxisCrossingCorner.TopLeft) return [-1, -1];
  if (corner === AxisCrossingCorner.TopRight) return [1, -1];
  if (corner === AxisCrossingCorner.BottomRight) return [1, 1];

  return [-1, 1];
};

const axisTickEndpointPolicyOf = (guide: IRPlotAxisGuide): AxisTickEndpointPolicyToken | undefined => {
  const endpoint = guide.ticks?.endpoint;
  return endpoint !== undefined && endpoint !== false ? endpoint : undefined;
};

const hasAxisArrowEnd = (
  arrow: NonNullable<AxisLineToken['arrow']>['negative'] | NonNullable<AxisLineToken['arrow']>['positive'],
): boolean => arrow !== undefined && arrow !== false;

const shouldHideEndpointTickMark = (
  guide: IRPlotAxisGuide,
  projected: number,
  range: readonly [number, number],
  tickLength: number,
): boolean => {
  if (guide.ticks?.endpoint === false) return false;

  const arrow = axisLineTokenOf(guide)?.arrow;
  if (arrow === undefined) return false;

  const endpoint = axisTickEndpointPolicyOf(guide);
  if (endpoint?.hideWhenArrow === false) return false;

  const distance = endpoint?.distance ?? tickLength + 6;
  const [negative, positive] = range;

  return (
    (hasAxisArrowEnd(arrow.negative) && Math.abs(projected - negative) <= distance) ||
    (hasAxisArrowEnd(arrow.positive) && Math.abs(projected - positive) <= distance)
  );
};

const shouldHideEndpointTickLabel = (
  guide: IRPlotAxisGuide,
  projected: number,
  range: readonly [number, number],
  tickLength: number,
): boolean =>
  axisTickEndpointPolicyOf(guide)?.affect === AxisTickEndpointAffect.MarkAndLabel &&
  shouldHideEndpointTickMark(guide, projected, range, tickLength);

const unitVectorOf = (vector: readonly [number, number]): [number, number] => {
  const length = Math.hypot(vector[0], vector[1]) || 1;
  return [vector[0] / length, vector[1] / length];
};

type CartesianAxisSide = 'top' | 'right' | 'bottom' | 'left';

const cartesianAxisSideFromEdge = (edge: string): CartesianAxisSide => {
  if (
    edge !== AxisCardinalSide.Top &&
    edge !== AxisCardinalSide.Right &&
    edge !== AxisCardinalSide.Bottom &&
    edge !== AxisCardinalSide.Left
  ) {
    throw new RetikzPlotError(
      `plot: cartesian axis edge placement must be one of top, right, bottom, or left (got "${edge}")`,
    );
  }

  return edge;
};

const cartesianAxisSideOf = (guide: IRPlotAxisGuide, isX: boolean): CartesianAxisSide => {
  const assertCartesianAxisSideCompatible = (side: CartesianAxisSide, isXAxis: boolean): void => {
    if (isXAxis && side !== AxisCardinalSide.Top && side !== AxisCardinalSide.Bottom) {
      throw new RetikzPlotError(`plot: cartesian x axis only supports top or bottom side placement (got "${side}")`);
    }

    if (!isXAxis && side !== AxisCardinalSide.Left && side !== AxisCardinalSide.Right) {
      throw new RetikzPlotError(`plot: cartesian y axis only supports left or right side placement (got "${side}")`);
    }
  };

  const placement = guide.placement;
  if (placement === undefined || placement.kind === AxisPlacementKind.Auto) {
    return isX ? AxisCardinalSide.Bottom : AxisCardinalSide.Left;
  }

  const side =
    placement.kind === AxisPlacementKind.Edge
      ? cartesianAxisSideFromEdge(placement.edge)
      : placement.kind === AxisPlacementKind.Origin
        ? (placement.tickSide ?? defaultOriginAxisTickSideOf(isX ? 'x' : 'y'))
        : placement.side;
  if (placement.kind === AxisPlacementKind.Origin) {
    if (isX && side !== AxisCardinalSide.Top && side !== AxisCardinalSide.Bottom) {
      throw new RetikzPlotError(`plot: cartesian x origin axis tickSide must be top or bottom (got "${side}")`);
    }

    if (!isX && side !== AxisCardinalSide.Left && side !== AxisCardinalSide.Right) {
      throw new RetikzPlotError(`plot: cartesian y origin axis tickSide must be left or right (got "${side}")`);
    }
  }

  assertCartesianAxisSideCompatible(side, isX);

  return side;
};

const axisPlacementOffsetOf = (guide: IRPlotAxisGuide): number =>
  guide.placement?.kind === AxisPlacementKind.Side ||
  guide.placement?.kind === AxisPlacementKind.Edge ||
  guide.placement?.kind === AxisPlacementKind.Origin
    ? (guide.placement.offset ?? 0)
    : 0;

/** y 轴标题默认旋转：让文字局部顶部朝向轴线 */
const cartesianYAxisTitleRotateOf = (side: CartesianAxisSide): number => (side === AxisCardinalSide.Right ? -90 : 90);

/** 由轴投影与最终绘图区生成网格，与标签和标题的布局无关 */
const lowerCartesianGrid = (
  guide: IRPlotAxisGuide,
  plotArea: BoundsRect,
  isX: boolean,
  project: PositionScale,
  ticks: TickSet,
  context?: ProvenanceContext,
): IRScope | null => {
  if (!guide.grid) return null;
  const grid = axisGridTokenOf(guide);
  const majorBandPosition = grid?.bandPosition;
  const majorCoordinates = resolveAxisGridCoordinates(project, ticks, grid, value =>
    gridCoordinateOf(project, value, majorBandPosition),
  );
  const segmentAt = (position: number): Segment =>
    isX
      ? [
          [position, plotArea.y],
          [position, plotArea.y + plotArea.height],
        ]
      : [
          [plotArea.x, position],
          [plotArea.x + plotArea.width, position],
        ];
  const gridSegments = majorCoordinates.map(segmentAt);
  const gridPath = segmentsToPath(gridSegments, { drawOpacity: 0.15, ...axisGridStyleOf(grid) });

  const minorGrid = axisMinorGridTokenOf(grid);
  const minorBandPosition = minorGrid?.bandPosition ?? majorBandPosition;
  const minorTicks =
    minorGrid === undefined
      ? null
      : filterOverlappingGridCoordinates(
          resolveAxisGridCoordinates(project, ticks, minorGrid, value =>
            gridCoordinateOf(project, value, minorBandPosition),
          ),
          majorCoordinates,
        );
  const minorSegments = (minorTicks ?? []).map(segmentAt);
  const minorGridPath = segmentsToPath(minorSegments, { drawOpacity: 0.08, ...axisGridStyleOf(minorGrid) });

  const gridChildren = [gridPath, minorGridPath].filter((path): path is IRPath => path !== null);
  if (!gridChildren.length) return null;
  return {
    type: 'scope',
    ...guideScopeProps(guide, 'grid', context),
    children: gridChildren,
    defaults: { path: { style: { stroke: 'currentColor' } } },
  };
};

/** cartesian guide：直线轴 + 竖 / 横刻度 + grid 跨绘图区直线 */
export const lowerCartesianGuide = (
  guide: IRPlotAxisGuide,
  ctx: GuideContext,
  context: ProvenanceContext | undefined,
): LoweredGuide => {
  const measure = ctx.textMeasurer;

  const { plotArea, fontSize, labelGap: configuredLabelGap, axisOrientation, xTicks, yTicks, projectX, projectY } = ctx;
  const labelGap = configuredLabelGap ?? DEFAULT_AXIS_LABEL_GAP;
  const left = plotArea.x;
  const right = plotArea.x + plotArea.width;
  const top = plotArea.y;
  const bottom = plotArea.y + plotArea.height;
  const tickLength = axisTickLengthOf(guide);
  const tickLabelGap = axisTickLabelGapOf(guide);
  const tickLabelStyle = axisTickLabelStyleOf(guide);
  const showLabels = tickLabelStyle !== false;

  // cartesian1D 给 axisOrientation 覆盖（单维角色恒 x，但轴可竖排）；cartesian2D 按 dimension 判
  const isX = axisOrientation !== undefined ? axisOrientation === 'horizontal' : guide.dimension === 'x';
  const ticks = isX ? xTicks : yTicks;
  const project = isX ? projectX : projectY;
  const side = cartesianAxisSideOf(guide, isX);
  const offset = axisPlacementOffsetOf(guide);
  const originPlacement = guide.placement?.kind === AxisPlacementKind.Origin ? guide.placement : undefined;
  const originValue = originPlacement?.origin ?? 0;
  const axisY =
    originPlacement !== undefined && isX
      ? projectY.coordinate(originValue) + (side === AxisCardinalSide.Top ? -offset : offset)
      : side === AxisCardinalSide.Top
        ? top - offset
        : bottom + offset;
  const axisX =
    originPlacement !== undefined && !isX
      ? projectX.coordinate(originValue) + (side === AxisCardinalSide.Left ? -offset : offset)
      : side === AxisCardinalSide.Right
        ? right + offset
        : left - offset;
  const tickDirection = side === AxisCardinalSide.Top || side === AxisCardinalSide.Left ? -1 : 1;
  const axisLineToken = axisLineTokenOf(guide);

  // ---- 轴层 ----
  const axisLine: Segment = (() => {
    const extent = axisLineToken?.extent;
    if (extent !== undefined && extent !== AxisLineExtentTarget.PlotArea) {
      const from = project.coordinate(extent.from);
      const to = project.coordinate(extent.to);

      return isX
        ? [
            [from, axisY],
            [to, axisY],
          ]
        : [
            [axisX, from],
            [axisX, to],
          ];
    }

    return isX
      ? [
          [left, axisY],
          [right, axisY],
        ]
      : [
          [axisX, bottom],
          [axisX, top],
        ];
  })();
  const axisRange: readonly [number, number] = isX
    ? [axisLine[0][0], axisLine[1][0]]
    : [axisLine[0][1], axisLine[1][1]];

  const tickEntries = ticks.values.map((value, index) => ({
    value,
    label: ticks.labels[index],
    projected: project.coordinate(value),
  }));
  const visibleTickMarkEntries = tickEntries.filter(entry => {
    if (shouldHideCrossingTickMark(guide, entry.value)) return false;
    return !shouldHideEndpointTickMark(guide, entry.projected, axisRange, tickLength);
  });
  const tickSegments: Array<Segment> = visibleTickMarkEntries.map(entry => {
    const p = entry.projected;
    return isX
      ? [
          [p, axisY],
          [p, axisY + tickDirection * tickLength],
        ]
      : [
          [axisX, p],
          [axisX + tickDirection * tickLength, p],
        ];
  });
  const tickShapePlacements: Array<TickShapePlacement> = visibleTickMarkEntries.map(entry => {
    const p = entry.projected;
    return isX
      ? { point: [p, axisY], normal: [0, tickDirection], tangent: [1, 0] }
      : { point: [axisX, p], normal: [tickDirection, 0], tangent: [0, -1] };
  });

  const axisLineStyle = axisLineStyleOf(guide);
  const tickLineStyle = axisTickLineStyleOf(guide);
  const axisLinePath =
    axisLineStyle === false
      ? null
      : (() => {
          const path = segmentsToPath([axisLine], axisLineStyle);
          const arrow = axisLineArrowsOf(guide);
          return path !== null && arrow !== undefined ? { ...path, arrow } : path;
        })();
  const tickPath = tickLineStyle === false ? null : segmentsToPath(tickSegments, tickLineStyle);
  const tickShapeNodes = axisTickShapeNodesOf(guide, tickShapePlacements);

  const labels: Array<IRNode> = showLabels
    ? (() => {
        const cornerLabels: Array<IRNode> = [];
        const layoutLabels = tickEntries.flatMap((entry): Array<IRNode> => {
          if (shouldHideCrossingTickLabel(guide, entry.value)) return [];
          if (shouldHideEndpointTickLabel(guide, entry.projected, axisRange, tickLength)) return [];

          const p = entry.projected;
          const text = entry.label;
          const isCornerLabel = shouldUseCrossingCornerLabel(guide, entry.value);
          const position: [number, number] = (() => {
            if (isCornerLabel) {
              const vector = crossingCornerVectorOf(axisCrossingTokenOf(guide)?.corner);
              const distance = tickLength + tickLabelGap + fontSize / 2;

              return isX
                ? [p + vector[0] * distance, axisY + vector[1] * distance]
                : [axisX + vector[0] * distance, p + vector[1] * distance];
            }

            return isX
              ? [
                  p,
                  axisY +
                    tickDirection *
                      (tickLength +
                        tickLabelGap +
                        measure({ type: 'node', text, ...guideTextSourceProps(tickLabelStyle, fontSize) }, fontSize)
                          .height /
                          2),
                ]
              : [
                  axisX +
                    tickDirection *
                      (tickLength +
                        tickLabelGap +
                        measure({ type: 'node', text, ...guideTextSourceProps(tickLabelStyle, fontSize) }, fontSize)
                          .width /
                          2),
                  p,
                ];
          })();
          const node: IRNode = { type: 'node', position, text, ...guideTextSourceProps(tickLabelStyle, fontSize) };
          if (isCornerLabel) {
            cornerLabels.push(node);
            return [];
          }

          return [node];
        });

        return [
          ...layoutTickLabelNodes(guide, layoutLabels, {
            fontSize,
            textMeasurer: measure,
            mode: isX ? 'cartesian-x' : 'cartesian-y',
            axis: isX ? 'x' : 'y',
            axisRange: isX ? [left, right] : [top, bottom],
            sideNormal: isX ? [0, tickDirection] : [tickDirection, 0],
          }),
          ...cornerLabels,
        ];
      })()
    : [];

  const titleNode = ((): IRNode | null => {
    const title = axisTitleOf(guide);
    if (title === null) return null;

    const axisTangent = unitVectorOf([axisLine[1][0] - axisLine[0][0], axisLine[1][1] - axisLine[0][1]]);
    const rotate = axisTitleRotateOf(title, isX ? undefined : cartesianYAxisTitleRotateOf(side), axisTangent);
    const titleStyle = axisTitleTextStyleOf(title, axisTangent);
    const titlePadding = title.padding ?? labelGap;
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
        const position = nodePointOf(node);
        return isX ? Math.abs(position[1] - axisY) + size.height / 2 : Math.abs(position[0] - axisX) + size.width / 2;
      }),
    );
    const labelOffset = Math.max(tickLength, labelBand) + titlePadding + (isX ? titleSize.height : titleSize.width) / 2;
    const placementRatio = axisTitlePlacementRatioOf(title.placement);
    const baseX = axisLine[0][0] + (axisLine[1][0] - axisLine[0][0]) * placementRatio;
    const baseY = axisLine[0][1] + (axisLine[1][1] - axisLine[0][1]) * placementRatio;
    const axisNormal: [number, number] = isX ? [0, tickDirection] : [tickDirection, 0];
    const basePosition: [number, number] = isX
      ? [baseX, baseY + tickDirection * labelOffset]
      : [baseX + tickDirection * labelOffset, baseY];
    const position = shiftedAxisTitlePosition(basePosition, axisTangent, axisNormal, title.shift);

    return {
      type: 'node',
      position,
      text: title.text,
      ...guideTextSourceProps(titleStyle, fontSize),
      ...(rotate !== undefined ? { rotate } : {}),
    };
  })();

  const axisChildren: Array<IRPath | IRNode> = [
    ...([axisLinePath, tickPath].filter(Boolean) as Array<IRPath>),
    ...tickShapeNodes,
    ...labels,
  ];
  if (titleNode) axisChildren.push(titleNode);
  const axisLayer: IRScope | null =
    axisChildren.length > 0
      ? (() => {
          return {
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
        })()
      : null;

  const gridLayer = lowerCartesianGrid(guide, plotArea, isX, project, ticks, context);
  return { gridLayer, axisLayer };
};
