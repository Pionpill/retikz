import type { CoreDependencyProvider, ScenePrimitive, ShapeAnchorName } from '@retikz/core';
import {
  boundaryFromContour,
  boundsConnectionEnvelope,
  contourCommands,
  contourToPathCommands,
  contourToPathPrimitive,
  defineShape,
  filletContour,
  buildPathPrimitiveStyle,
} from '@retikz/core';
import { NonNegativeNumberSchema, PositiveNumberSchema } from '@retikz/foundation';
import {
  DEFAULT_EPSILON,
  DEG_TO_RAD,
  RAD_TO_DEG,
  boundsOf,
  centerOfBounds,
  collectArcBoundingCandidates,
  halfAxesOfBounds,
  localToWorld,
  normalizeAngleRange,
  pointAtArcAngle,
  worldToLocal,
} from '@retikz/math';
import type { CenteredBox, Position } from '@retikz/math';
import type { infer as ZodInfer } from 'zod';
import { number, strictObject } from 'zod';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';
import { BuiltinExtensionShapeName } from '../constants';

const SectorShapeParamsSchema = strictObject({
  /** 内半径（用户单位）；为 `0` 时绘制实心饼状扇形，与 `outerRadius` 相等时退化为开放圆弧 */
  innerRadius: NonNegativeNumberSchema.describe(
    'Inner radius in user units; 0 = solid pie slice, equal to outerRadius = open arc.',
  ),
  /** 外半径（用户单位），必须大于等于 `innerRadius`；两者相等时绘制零厚度开放圆弧 */
  outerRadius: PositiveNumberSchema.describe(
    'Outer radius in user units; must be >= innerRadius, equality produces an open arc.',
  ),
  /** 起始角度（角度制），采用屏幕极坐标约定：0 度指向右侧正 x 轴，90 度指向下方正 y 轴 */
  startAngle: number().describe(
    'Start angle in degrees; polar convention 0°=+x, 90°=+y (screen y-down), matching core polar.',
  ),
  /** 终止角度（角度制），在屏幕坐标系中从 `startAngle` 顺时针扫过至该角度 */
  endAngle: number().describe('End angle in degrees; swept clockwise in screen space from startAngle.'),
  /** 有厚度扇区的统一拐角圆角半径（用户单位），省略或为 `0` 时保持尖角，单个拐角会自动钳制以避免自交 */
  cornerRadius: NonNegativeNumberSchema.optional().describe(
    'Corner radius in user units for positive-thickness sectors; 0 / omitted = sharp corners. Clamped per corner to the largest non-self-intersecting fillet.',
  ),
}).refine(params => params.outerRadius >= params.innerRadius, {
  message: 'outerRadius must be greater than or equal to innerRadius',
});

/**
 * 扇区形状（`sector`）的参数类型
 * @description 通过内外半径与起止角度定义实心扇形、圆环扇区或零厚度开放圆弧，并支持为有厚度扇区配置可选拐角圆角 `cornerRadius`
 */
export type SectorShapeParams = ZodInfer<typeof SectorShapeParamsSchema>;

/** 扇区的派生极坐标与包围盒几何信息 */
type SectorGeometry = {
  /** 归一化后的起止与中间角度（角度制） */
  range: { start: number; end: number; mid: number };
  /** 扇区轴对齐包围盒的半宽与半高 */
  aabbHalfAxes: { halfWidth: number; halfHeight: number };
  /** 扇区圆心相对轴对齐包围盒中心的偏移量 */
  apexOffset: Position;
  /** 扇区面积质心相对轴对齐包围盒中心的偏移量 */
  centroidOffset: Position;
  /** 边界射线求解起点相对轴对齐包围盒中心的偏移量 */
  boundaryOriginOffset: Position;
};

type InputSectorGeometry = Pick<SectorShapeParams, 'innerRadius' | 'outerRadius' | 'startAngle' | 'endAngle'>;

/**
 * 计算扇区的归一化角度范围、轴对齐包围盒半轴以及圆心、质心与边界射线起点的局部偏移
 * @param params 扇区半径与起止角度参数
 * @returns 派生后的扇区几何信息
 * @throws {RetikzExtensionError} 当包围盒候选点集为空时抛出
 */
const computeSectorGeometry = (params: InputSectorGeometry): SectorGeometry => {
  const { innerRadius, outerRadius, startAngle, endAngle } = params;
  const range = normalizeAngleRange(startAngle, endAngle);
  const apex: Position = [0, 0];
  const candidates: Array<Position> = innerRadius === 0 ? [apex] : [];
  candidates.push(
    ...collectArcBoundingCandidates({
      center: apex,
      radius: outerRadius,
      startAngleDeg: range.start,
      endAngleDeg: range.end,
    }),
  );
  if (innerRadius > 0) {
    candidates.push(
      ...collectArcBoundingCandidates({
        center: apex,
        radius: innerRadius,
        startAngleDeg: range.start,
        endAngleDeg: range.end,
      }),
    );
  }

  const bounds = boundsOf(candidates);
  if (bounds === undefined) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: 'computeSectorGeometry: bounding candidates must not be empty.',
      details: { candidateCount: candidates.length, shape: 'sector' },
    });
  }

  const aabbCenter = centerOfBounds(bounds);
  const apexOffset: Position = [-aabbCenter[0], -aabbCenter[1]];
  const sweepRadians = (range.end - range.start) * DEG_TO_RAD;
  const midAngleRadians = range.mid * DEG_TO_RAD;
  const halfSweepRadians = sweepRadians / 2;
  const areaDenominator = outerRadius * outerRadius - innerRadius * innerRadius;
  const centroidRadius =
    Math.abs(halfSweepRadians) < DEFAULT_EPSILON || Math.abs(areaDenominator) < 1e-12
      ? (outerRadius + innerRadius) / 2
      : (2 / 3) *
        (Math.sin(halfSweepRadians) / halfSweepRadians) *
        ((outerRadius * outerRadius * outerRadius - innerRadius * innerRadius * innerRadius) / areaDenominator);
  const centroidLocal: Position = [
    Math.cos(midAngleRadians) * centroidRadius,
    Math.sin(midAngleRadians) * centroidRadius,
  ];
  const boundaryOriginRadius = innerRadius > 0 ? (innerRadius + outerRadius) / 2 : centroidRadius;
  const boundaryOriginLocal: Position = [
    Math.cos(midAngleRadians) * boundaryOriginRadius,
    Math.sin(midAngleRadians) * boundaryOriginRadius,
  ];

  return {
    range,
    aabbHalfAxes: halfAxesOfBounds(bounds),
    apexOffset,
    centroidOffset: [centroidLocal[0] - aabbCenter[0], centroidLocal[1] - aabbCenter[1]],
    boundaryOriginOffset: [boundaryOriginLocal[0] - aabbCenter[0], boundaryOriginLocal[1] - aabbCenter[1]],
  };
};

/**
 * 根据半径和角度计算相对扇区圆心的局部极坐标点
 * @param radius 极径长度
 * @param angleDegrees 屏幕极坐标系下的角度（角度制）
 * @returns 相对圆心的二维坐标点
 */
const sectorPolarPoint = (radius: number, angleDegrees: number): Position =>
  pointAtArcAngle([0, 0], radius, angleDegrees);

/**
 * 将相对扇区圆心的局部坐标转换为世界坐标
 * @param rect 节点的中心包围盒与旋转变换信息
 * @param apexOffset 扇区圆心相对包围盒中心的偏移量
 * @param localFromApex 相对扇区圆心的局部坐标
 * @returns 世界坐标系下的点位
 */
const toWorld = (rect: CenteredBox, apexOffset: Position, localFromApex: Position): Position =>
  localToWorld(rect, [localFromApex[0] + apexOffset[0], localFromApex[1] + apexOffset[1]]);

/**
 * 构造有厚度扇区在世界坐标系下的闭合轮廓段列表
 * @description 内半径为 `0` 时由两条径向边与一条外圆弧组成；内半径大于 `0` 时额外包含反向内圆弧
 * @param rect 节点的中心包围盒与旋转变换信息
 * @param params 扇区形状参数
 * @returns 包含派生几何与闭合轮廓段列表的对象
 */
const sectorSegments = (rect: CenteredBox, params: SectorShapeParams) => {
  const geometry = computeSectorGeometry(params);
  const { innerRadius, outerRadius } = params;
  const { start, end } = geometry.range;
  const apex = toWorld(rect, geometry.apexOffset, [0, 0]);
  const rotationDegrees = (rect.rotate ?? 0) * RAD_TO_DEG;
  const outerStart = toWorld(rect, geometry.apexOffset, sectorPolarPoint(outerRadius, start));
  if (innerRadius > 0 && innerRadius < outerRadius) {
    const innerStart = toWorld(rect, geometry.apexOffset, sectorPolarPoint(innerRadius, start));
    const innerEnd = toWorld(rect, geometry.apexOffset, sectorPolarPoint(innerRadius, end));

    return {
      geometry,
      segments: [
        { kind: 'line' as const, from: innerStart, to: outerStart },
        {
          kind: 'arc' as const,
          center: apex,
          radius: outerRadius,
          startAngle: start + rotationDegrees,
          endAngle: end + rotationDegrees,
        },
        {
          kind: 'line' as const,
          from: toWorld(rect, geometry.apexOffset, sectorPolarPoint(outerRadius, end)),
          to: innerEnd,
        },
        {
          kind: 'arc' as const,
          center: apex,
          radius: innerRadius,
          startAngle: end + rotationDegrees,
          endAngle: start + rotationDegrees,
          counterClockwise: true,
        },
      ],
    };
  }

  return {
    geometry,
    segments: [
      { kind: 'line' as const, from: apex, to: outerStart },
      {
        kind: 'arc' as const,
        center: apex,
        radius: outerRadius,
        startAngle: start + rotationDegrees,
        endAngle: end + rotationDegrees,
      },
      { kind: 'line' as const, from: toWorld(rect, geometry.apexOffset, sectorPolarPoint(outerRadius, end)), to: apex },
    ],
  };
};

/**
 * 计算零厚度开放圆弧上距离目标方向最近的投影边界点
 * @description 当目标方向超出圆弧角度范围时，吸附到角度距离更近的起始或终止端点
 * @param rect 节点的中心包围盒与旋转变换信息
 * @param toward 世界坐标系中的目标方向点
 * @param params 扇区形状参数
 * @returns 开放圆弧上对应的世界坐标点
 */
const openSectorBoundaryPoint = (rect: CenteredBox, toward: Position, params: SectorShapeParams): Position => {
  const geometry = computeSectorGeometry(params);
  const radius = params.outerRadius;
  const { start, end } = geometry.range;
  const local = worldToLocal(rect, toward);
  const fromCenter: Position = [local[0] - geometry.apexOffset[0], local[1] - geometry.apexOffset[1]];
  let angle = Math.atan2(fromCenter[1], fromCenter[0]) * RAD_TO_DEG;

  while (angle < start) angle += 360;

  while (angle >= start + 360) angle -= 360;
  const projectedAngle = angle <= end ? angle : angle - end <= start + 360 - angle ? end : start;

  return toWorld(rect, geometry.apexOffset, sectorPolarPoint(radius, projectedAngle));
};

/**
 * 扇区形状定义（`sector`）
 * @description 支持实心扇形、圆环扇区与零厚度开放圆弧三种形态，外接尺寸直接由内外半径与角度范围决定，并以圆心作为节点定位基准。
 * 提供 `apex`、`center`、`centroid`、`outer-arc-mid`、`inner-arc-mid`、`start-edge-mid` 与 `end-edge-mid` 具名锚点；
 * 节点缩放时会按面积比例同步缩放内外半径与圆角半径
 */
export const sectorShapeDefinition = defineShape<SectorShapeParams>({
  name: BuiltinExtensionShapeName.Sector,
  paramsSchema: SectorShapeParamsSchema,
  computeCircumscribedGeometry: (_halfWidth, _halfHeight, params) => {
    const { aabbHalfAxes, apexOffset } = computeSectorGeometry(params);
    return { ...aabbHalfAxes, offset: [-apexOffset[0], -apexOffset[1]] };
  },
  computeBoundaryPoint: (rect, toward, params) => {
    if (params.innerRadius === params.outerRadius) return openSectorBoundaryPoint(rect, toward, params);

    const { geometry, segments } = sectorSegments(rect, params);
    const fillets = filletContour(segments, params.cornerRadius);
    const originWorld = localToWorld(rect, geometry.boundaryOriginOffset);

    return boundaryFromContour(segments, params.cornerRadius, originWorld, toward, fillets) ?? originWorld;
  },
  resolveAnchor: (rect, name: ShapeAnchorName, params) => {
    const geometry = computeSectorGeometry(params);
    const { innerRadius, outerRadius } = params;
    const { start, end, mid } = geometry.range;

    switch (name) {
      case 'apex':
      case 'center':
        return toWorld(rect, geometry.apexOffset, [0, 0]);
      case 'centroid':
        return localToWorld(rect, geometry.centroidOffset);
      case 'outer-arc-mid':
        return toWorld(rect, geometry.apexOffset, sectorPolarPoint(outerRadius, mid));
      case 'inner-arc-mid':
        return toWorld(rect, geometry.apexOffset, sectorPolarPoint(innerRadius, mid));
      case 'start-edge-mid':
        return toWorld(rect, geometry.apexOffset, sectorPolarPoint((innerRadius + outerRadius) / 2, start));
      case 'end-edge-mid':
        return toWorld(rect, geometry.apexOffset, sectorPolarPoint((innerRadius + outerRadius) / 2, end));
      default:
        return undefined;
    }
  },
  computeConnectionEnvelope: boundsConnectionEnvelope,
  *emit(rect, style, round, params): Iterable<ScenePrimitive> {
    if (params.innerRadius === params.outerRadius) {
      const geometry = computeSectorGeometry(params);
      const { start, end } = geometry.range;
      const rotationDegrees = (rect.rotate ?? 0) * RAD_TO_DEG;
      const center = toWorld(rect, geometry.apexOffset, [0, 0]);
      const startPoint = toWorld(rect, geometry.apexOffset, sectorPolarPoint(params.outerRadius, start));
      yield {
        type: 'path',
        commands: [
          { kind: 'move', to: [round(startPoint[0]), round(startPoint[1])] },
          {
            kind: 'arc',
            center: [round(center[0]), round(center[1])],
            radius: round(params.outerRadius),
            startAngle: start + rotationDegrees,
            endAngle: end + rotationDegrees,
          },
        ],
        ...buildPathPrimitiveStyle(style, { fill: 'transparent' }),
      };

      return;
    }

    const { segments } = sectorSegments(rect, params);
    const fillets = filletContour(segments, params.cornerRadius);
    const path = contourToPathPrimitive(
      contourToPathCommands(contourCommands(segments, params.cornerRadius, fillets), round),
      style,
    );
    if (params.innerRadius > 0) path.fillRule = 'evenodd';
    yield path;
  },
  scaleParams: (params, scaleX, scaleY) => {
    const factor = Math.sqrt(scaleX * scaleY);
    return {
      ...params,
      innerRadius: params.innerRadius * factor,
      outerRadius: params.outerRadius * factor,
      ...(params.cornerRadius === undefined ? {} : { cornerRadius: params.cornerRadius * factor }),
    };
  },
});

/** 扇区形状（`sector`）的静态 Core 依赖提供者，用于向 Core 注册 `sectorShapeDefinition` */
export const sectorShapeProvider: CoreDependencyProvider = Object.freeze<CoreDependencyProvider>({
  key: { capability: 'shape', name: sectorShapeDefinition.name },
  makeDefinition: () => sectorShapeDefinition,
});
