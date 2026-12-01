import type { IRNode, IRPath, IRScope } from '@retikz/core';
import type { Position } from '@retikz/math';
import { pointAtArcAngle } from '@retikz/math';

import type { GuideContext, LoweredGuide, PolarCoordinateFrame, ProvenanceContext } from '../../contract';
import { layoutPolarAngularLabel, polarFixedRadiusSteps } from '../../providers';
import type { IRPlotAxisGuide } from '../../schemas';
import { DEFAULT_AXIS_LABEL_GAP, guideTextSourceProps } from '../../shared';
import type { Segment, TickShapePlacement } from './axis-shared';
import {
  lineStyleProps,
  axisLineStyleOf,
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
import { DEG_TO_RAD, rotatedLabelSizeOf, layoutTickLabelNodes } from './tick-label';

/**
 * 极坐标点投影的窄返回值 helper
 * @description guide lowering 的 IR step 需要确定 Position；若上游 scale/tick 契约被破坏，则返回 [NaN, NaN] 让问题显性暴露
 */
const finitePolarPoint = (center: Position, angleDeg: number, radius: number): Position =>
  Number.isFinite(angleDeg) && Number.isFinite(radius) ? pointAtArcAngle(center, radius, angleDeg) : [NaN, NaN];

/** frame 插值模式下的一条固定半径边界；退化 chord 骨架不产路径 */
const fixedRadiusPath = (frame: PolarCoordinateFrame, radius: number): IRPath | null => {
  const children = polarFixedRadiusSteps(frame, radius);
  return children === null ? null : { type: 'path', children };
};

/**
 * polar angular axis：外圆弧轴线 + 每角向刻度短径向刻度线 + 圆周外标签
 * @description 轴线 = arc step（半径 outerRadius）；刻度 = 圆周点向外 DEFAULT_AXIS_TICK_LENGTH 短线；
 *   标签视觉盒从 outerRadius + tickLength + gap 锚点向对应象限外展。grid:true → 每刻度一条圆心→外圆辐条
 */
export const lowerAngularAxis = (
  guide: IRPlotAxisGuide,
  ctx: GuideContext,
  frame: PolarCoordinateFrame,
  context: ProvenanceContext | undefined,
): LoweredGuide => {
  const measure = ctx.textMeasurer;

  const { fontSize, labelGap: configuredLabelGap, angularTicks } = ctx;
  const labelGap = configuredLabelGap ?? DEFAULT_AXIS_LABEL_GAP;
  const ticks = angularTicks ?? { values: [], labels: [] };
  const scale = frame.primary;
  const outer = frame.outerRadius;
  const tickLength = axisTickLengthOf(guide);
  const tickLabelGap = axisTickLabelGapOf(guide);
  const tickLabelStyle = axisTickLabelStyleOf(guide);
  const showLabels = tickLabelStyle !== false;

  // ---- 轴层 ----
  const tickSegments: Array<Segment> = ticks.values.map(value => {
    const theta = scale.coordinate(value);
    return [finitePolarPoint(frame.center, theta, outer), finitePolarPoint(frame.center, theta, outer + tickLength)];
  });
  const tickShapePlacements: Array<TickShapePlacement> = ticks.values.map(value => {
    const theta = scale.coordinate(value);
    const point = finitePolarPoint(frame.center, theta, outer);
    const radians = theta * DEG_TO_RAD;

    return { point, normal: [Math.cos(radians), Math.sin(radians)], tangent: [-Math.sin(radians), Math.cos(radians)] };
  });

  const axisLineStyle = axisLineStyleOf(guide);
  const tickLineStyle = axisTickLineStyleOf(guide);
  const tickPath = tickLineStyle === false ? null : segmentsToPath(tickSegments, tickLineStyle);
  const tickShapeNodes = axisTickShapeNodesOf(guide, tickShapePlacements);
  const fixedRadiusAxis = fixedRadiusPath(frame, outer);

  const axisChildren: Array<IRPath | IRNode> =
    axisLineStyle === false || fixedRadiusAxis === null
      ? []
      : [{ ...fixedRadiusAxis, style: { ...fixedRadiusAxis.style, ...lineStyleProps(axisLineStyle) } }];
  if (tickPath) axisChildren.push(tickPath);
  axisChildren.push(...tickShapeNodes);

  const labels: Array<IRNode> = showLabels
    ? layoutTickLabelNodes(
        guide,
        ticks.values.map((value, index): IRNode => {
          const theta = scale.coordinate(value);
          const text = ticks.labels[index] ?? '';
          const labelLayout = layoutPolarAngularLabel(
            frame.center,
            outer,
            { angle: theta, text, node: { type: 'node', ...guideTextSourceProps(tickLabelStyle, fontSize) } },
            fontSize,
            tickLength + tickLabelGap,
            measure,
          );

          return {
            type: 'node',
            position: labelLayout.position,
            text,
            ...guideTextSourceProps(
              { ...tickLabelStyle, textAlign: tickLabelStyle.textAlign ?? labelLayout.align },
              fontSize,
            ),
          };
        }),
        { fontSize, textMeasurer: measure, mode: 'generic', axis: 'both' },
      )
    : [];

  const title = axisTitleOf(guide);
  if (title !== null) {
    const placementRatio = axisTitlePlacementRatioOf(title.placement);
    const titleAngle = frame.startAngle + (frame.endAngle - frame.startAngle) * placementRatio;
    const titleRadians = titleAngle * DEG_TO_RAD;
    const tangentSign = frame.endAngle >= frame.startAngle ? 1 : -1;
    const axisTangent: [number, number] = [-Math.sin(titleRadians) * tangentSign, Math.cos(titleRadians) * tangentSign];
    const axisNormal: [number, number] = [Math.cos(titleRadians), Math.sin(titleRadians)];
    const rotate = axisTitleRotateOf(title, undefined, axisTangent);
    const titleStyle = axisTitleTextStyleOf(title, axisTangent);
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
        return Math.abs(axisNormal[0]) * size.width + Math.abs(axisNormal[1]) * size.height;
      }),
    );
    const basePosition = finitePolarPoint(
      frame.center,
      titleAngle,
      outer +
        tickLength +
        tickLabelGap +
        labelBand +
        (title.padding ?? labelGap) +
        (Math.abs(axisNormal[0]) * titleSize.width + Math.abs(axisNormal[1]) * titleSize.height) / 2,
    );
    labels.push({
      type: 'node',
      position: shiftedAxisTitlePosition(basePosition, axisTangent, axisNormal, title.shift),
      text: title.text,
      ...guideTextSourceProps(titleStyle, fontSize),
      ...(rotate !== undefined ? { rotate } : {}),
    });
  }

  const axisLayer: IRScope = {
    type: 'scope',
    ...guideScopeProps(guide, 'axis', context),
    children: [...axisChildren, ...labels],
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

  // ---- 网格层（grid:true → 每角向刻度一条内外边界间的投影辐条）----
  let gridLayer: IRScope | null = null;
  if (guide.grid) {
    /** 分类间方向也沿 chord 边界投影，避免端点网格伸到外接圆 */
    const projectGridPoint = (angle: number, radius: number): Position =>
      frame.projectMappedRoles([angle, radius]) ?? [NaN, NaN];
    const grid = axisGridTokenOf(guide);
    const majorBandPosition = grid?.bandPosition;
    const majorCoordinates = resolveAxisGridCoordinates(scale, ticks, grid, value =>
      gridCoordinateOf(scale, value, majorBandPosition),
    );
    const spokes: Array<Segment> = majorCoordinates.map(theta => {
      return [projectGridPoint(theta, frame.innerRadius), projectGridPoint(theta, outer)];
    });
    const gridPath = segmentsToPath(spokes, { drawOpacity: 0.15, ...axisGridStyleOf(grid) });

    const minorGrid = axisMinorGridTokenOf(grid);
    const minorBandPosition = minorGrid?.bandPosition ?? majorBandPosition;
    const minorTicks =
      minorGrid === undefined
        ? null
        : filterOverlappingGridCoordinates(
            resolveAxisGridCoordinates(scale, ticks, minorGrid, value =>
              gridCoordinateOf(scale, value, minorBandPosition),
            ),
            majorCoordinates,
          );
    const minorSpokes: Array<Segment> =
      minorTicks === null
        ? []
        : minorTicks.map(theta => {
            return [projectGridPoint(theta, frame.innerRadius), projectGridPoint(theta, outer)];
          });
    const minorGridPath = segmentsToPath(minorSpokes, { drawOpacity: 0.08, ...axisGridStyleOf(minorGrid) });

    const gridChildren = [gridPath, minorGridPath].filter((path): path is IRPath => path !== null);
    if (gridChildren.length > 0) {
      gridLayer = {
        type: 'scope',
        ...guideScopeProps(guide, 'grid', context),
        children: gridChildren,
        defaults: {
          path: {
            style: { stroke: 'currentColor' },
          },
        },
      };
    }
  }

  return { gridLayer, axisLayer };
};

/**
 * polar radial axis：沿 startAngle 的投影轴线、刻度与标签
 * @description 轴线与刻度位置复用坐标帧的映射后投影，离散 chord 与多边形网格对齐；刻度垂直于投影轴线；
 *   标签 = 刻度点旁 Node text。grid:true 按相同径向值生成圆环或多边形网格
 */
export const lowerRadialAxis = (
  guide: IRPlotAxisGuide,
  ctx: GuideContext,
  frame: PolarCoordinateFrame,
  context: ProvenanceContext | undefined,
): LoweredGuide => {
  const measure = ctx.textMeasurer;

  const { fontSize, labelGap: configuredLabelGap, radialTicks } = ctx;
  const labelGap = configuredLabelGap ?? DEFAULT_AXIS_LABEL_GAP;
  const ticks = radialTicks ?? { values: [], labels: [] };
  const scale = frame.secondary;
  const baseAngle = frame.startAngle;
  /** 与 mark / 多边形网格共用映射后投影；无效 scale 输出沿用显性非有限坐标 */
  const projectRadius = (radius: number): Position => frame.projectMappedRoles([baseAngle, radius]) ?? [NaN, NaN];
  const unitPoint = projectRadius(1);
  const direction = Math.atan2(unitPoint[1] - frame.center[1], unitPoint[0] - frame.center[0]);
  const axisTangent: [number, number] = [Math.cos(direction), Math.sin(direction)];
  const tickLength = axisTickLengthOf(guide);
  const tickLabelGap = axisTickLabelGapOf(guide);
  const tickLabelStyle = axisTickLabelStyleOf(guide);
  const showLabels = tickLabelStyle !== false;

  // 辐条切向单位向量（垂直于辐条）；刻度短线与标签沿此方向朝一侧（-tangent）偏移，与 cartesian / angular 轴一致
  // 不沿辐条方向画刻度——否则首尾刻度会沿辐条越出内 / 外圆端点（各多出半个刻度长）
  const tangent: [number, number] = [-axisTangent[1], axisTangent[0]];

  // ---- 轴层 ----
  const axisLine: Segment = [projectRadius(frame.innerRadius), projectRadius(frame.outerRadius)];
  const tickSegments: Array<Segment> = ticks.values.map(value => {
    const radius = scale.coordinate(value);
    const point = projectRadius(radius);
    return [point, [point[0] - tangent[0] * tickLength, point[1] - tangent[1] * tickLength]];
  });
  const tickShapePlacements: Array<TickShapePlacement> = ticks.values.map(value => {
    const radius = scale.coordinate(value);
    const point = projectRadius(radius);

    return {
      point,
      normal: [-tangent[0], -tangent[1]],
      tangent: axisTangent,
    };
  });

  const axisLineStyle = axisLineStyleOf(guide);
  const tickLineStyle = axisTickLineStyleOf(guide);
  const axisLinePath = axisLineStyle === false ? null : segmentsToPath([axisLine], axisLineStyle);
  const tickPath = tickLineStyle === false ? null : segmentsToPath(tickSegments, tickLineStyle);
  const tickShapeNodes = axisTickShapeNodesOf(guide, tickShapePlacements);

  const labels: Array<IRNode> = showLabels
    ? layoutTickLabelNodes(
        guide,
        ticks.values.map((value, index): IRNode => {
          const radius = scale.coordinate(value);
          const point = projectRadius(radius);
          const text = ticks.labels[index];

          // 标签在刻度外侧（与刻度同侧、沿 -tangent），偏移 = 刻度长 + gap + 半字高
          const size = measure({ type: 'node', text, ...guideTextSourceProps(tickLabelStyle, fontSize) }, fontSize);
          const offset =
            tickLength + tickLabelGap + (Math.abs(tangent[0]) * size.width + Math.abs(tangent[1]) * size.height) / 2;
          const position: [number, number] = [point[0] - tangent[0] * offset, point[1] - tangent[1] * offset];

          return { type: 'node', position, text, ...guideTextSourceProps(tickLabelStyle, fontSize) };
        }),
        { fontSize, textMeasurer: measure, mode: 'generic', axis: 'both' },
      )
    : [];

  const title = axisTitleOf(guide);
  if (title !== null) {
    const placementRatio = axisTitlePlacementRatioOf(title.placement);
    const titleRadius = frame.innerRadius + (frame.outerRadius - frame.innerRadius) * placementRatio;
    const titlePoint = projectRadius(titleRadius);
    const axisNormal: [number, number] = [-tangent[0], -tangent[1]];
    const rotate = axisTitleRotateOf(title, undefined, axisTangent);
    const titleStyle = axisTitleTextStyleOf(title, axisTangent);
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
        return Math.abs(axisNormal[0]) * size.width + Math.abs(axisNormal[1]) * size.height;
      }),
    );
    const offset =
      tickLength +
      tickLabelGap +
      labelBand +
      (title.padding ?? labelGap) +
      (Math.abs(axisNormal[0]) * titleSize.width + Math.abs(axisNormal[1]) * titleSize.height) / 2;
    const basePosition: [number, number] = [
      titlePoint[0] + axisNormal[0] * offset,
      titlePoint[1] + axisNormal[1] * offset,
    ];
    labels.push({
      type: 'node',
      position: shiftedAxisTitlePosition(basePosition, axisTangent, axisNormal, title.shift),
      text: title.text,
      ...guideTextSourceProps(titleStyle, fontSize),
      ...(rotate !== undefined ? { rotate } : {}),
    });
  }

  const axisChildren: Array<IRPath | IRNode> = [
    ...([axisLinePath, tickPath].filter(Boolean) as Array<IRPath>),
    ...tickShapeNodes,
    ...labels,
  ];
  const axisLayer: IRScope | null =
    axisChildren.length > 0
      ? {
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
        }
      : null;

  // ---- 网格层（grid:true → 每径向刻度一个同心圆环）----
  let gridLayer: IRScope | null = null;
  if (guide.grid) {
    const grid = axisGridTokenOf(guide);
    const majorBandPosition = grid?.bandPosition;
    const majorCoordinates = resolveAxisGridCoordinates(scale, ticks, grid, value =>
      gridCoordinateOf(scale, value, majorBandPosition),
    );
    const rings: Array<IRPath> = majorCoordinates
      .filter(radius => Number.isFinite(radius) && radius > 0)
      .flatMap(radius => {
        const path = fixedRadiusPath(frame, radius);
        return path === null
          ? []
          : [{ ...path, style: { ...path.style, ...lineStyleProps({ drawOpacity: 0.15, ...axisGridStyleOf(grid) }) } }];
      });

    const minorGrid = axisMinorGridTokenOf(grid);
    const minorBandPosition = minorGrid?.bandPosition ?? majorBandPosition;
    const minorTicks =
      minorGrid === undefined
        ? null
        : filterOverlappingGridCoordinates(
            resolveAxisGridCoordinates(scale, ticks, minorGrid, value =>
              gridCoordinateOf(scale, value, minorBandPosition),
            ),
            majorCoordinates,
          );
    const minorRings: Array<IRPath> =
      minorTicks === null
        ? []
        : minorTicks
            .filter(radius => Number.isFinite(radius) && radius > 0)
            .flatMap(radius => {
              const path = fixedRadiusPath(frame, radius);
              return path === null
                ? []
                : [
                    {
                      ...path,
                      style: { ...path.style, ...lineStyleProps({ drawOpacity: 0.08, ...axisGridStyleOf(minorGrid) }) },
                    },
                  ];
            });

    const gridChildren = [...rings, ...minorRings];
    if (gridChildren.length > 0) {
      gridLayer = {
        type: 'scope',
        ...guideScopeProps(guide, 'grid', context),
        children: gridChildren,
        defaults: {
          path: {
            style: { stroke: 'currentColor' },
          },
        },
      };
    }
  }

  return { gridLayer, axisLayer };
};
