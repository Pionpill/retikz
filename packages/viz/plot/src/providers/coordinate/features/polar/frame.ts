import type { IRStep } from '@retikz/core';
import type { Position } from '@retikz/math';
import { DEFAULT_EPSILON, isFiniteNumber, pointAtArcAngle } from '@retikz/math';

import type { CoordinateFrame, DimensionRole, PolarCoordinateFrame, PositionScale } from '../../../../contract';
import { cellInterval, RETIKZ_POLAR_SEGMENT_SAMPLES } from '../../../../contract';
import { BuiltinPlotCoordinate, PolarInterpolation } from '../../../../schemas';

/**
 * 极坐标输出空间点 → 屏幕点
 * @description 角度约定由 `@retikz/math` 的 pointAtArcAngle 统一维护；plot 侧只保留坐标帧的 nullable 契约，
 *   让 mark lowering 可以跳过非有限输入点
 */
const polarPoint = (center: Position, angleDeg: number, radius: number): Position | null =>
  isFiniteNumber(angleDeg) && isFiniteNumber(radius) ? pointAtArcAngle(center, radius, angleDeg) : null;

/** 创建二维极坐标运行时坐标帧所需的已解析参数 */
export type InputPolarCoordinate = {
  /** 圆心（屏幕坐标） */
  center: Position;
  /** 内半径（user units） */
  innerRadius: number;
  /** 外半径（user units） */
  outerRadius: number;
  /** 角向起始角（度） */
  startAngle: number;
  /** 角向终止角（度） */
  endAngle: number;
  /** 固定半径边界与插值敏感 mark 共用的已解析连接空间 */
  interpolation: PolarInterpolation;
  /** 固定半径 chord 边界使用的有序角向结构骨架，单位为度 */
  angularSkeleton: ReadonlyArray<number>;
  /** angle 位置 scale */
  primary: PositionScale;
  /** radius 位置 scale */
  secondary: PositionScale;
};

/** 截取映射范围内的骨架并保留端点；按参数方向遍历，不推断最短跨缝路径 */
const polarSegmentAngles = (skeleton: ReadonlyArray<number>, start: number, end: number): Array<number> => {
  const low = Math.min(start, end);
  const high = Math.max(start, end);
  const middle = [...new Set(skeleton)].filter(angle => angle > low && angle < high);
  middle.sort((a, b) => (start <= end ? a - b : b - a));
  return [start, ...middle, end];
};

/**
 * 判断两个角度（单位为度）在圆周上是否指向同一方向
 * @param left 第一个角度（度）
 * @param right 第二个角度（度）
 * @returns 余弦与正弦分量差均在 `DEFAULT_EPSILON` 内时返回 `true`
 */
export const samePolarDirection = (left: number, right: number): boolean => {
  const leftRadians = (left * Math.PI) / 180;
  const rightRadians = (right * Math.PI) / 180;

  return (
    Math.abs(Math.cos(leftRadians) - Math.cos(rightRadians)) <= DEFAULT_EPSILON &&
    Math.abs(Math.sin(leftRadians) - Math.sin(rightRadians)) <= DEFAULT_EPSILON
  );
};

/**
 * 判断非零角向跨度的起止角度是否方向重合（形成闭合圆周）
 * @param startAngle 起始角度（度）
 * @param endAngle 终止角度（度）
 * @returns 起止角度不相等且方向重合时返回 `true`
 */
export const isClosedPolarSweep = (startAngle: number, endAngle: number): boolean =>
  Math.abs(endAngle - startAngle) > DEFAULT_EPSILON && samePolarDirection(startAngle, endAngle);

type PolarChordSegment = {
  startAngle: number;
  endAngle: number;
  ratio: number;
};

/** 在 angular skeleton 中定位合成角度所属的直弦段 */
const polarChordSegmentOf = (input: InputPolarCoordinate, thetaDeg: number): PolarChordSegment | null => {
  if (!Number.isFinite(thetaDeg) || input.angularSkeleton.length < 2) return null;

  const sweep = input.endAngle - input.startAngle;
  if (Math.abs(sweep) <= DEFAULT_EPSILON) return null;

  const direction = Math.sign(sweep);
  const sweepSpan = Math.abs(sweep);
  const skeleton = input.angularSkeleton
    .map(angle => ({ angle, distance: direction * (angle - input.startAngle) }))
    .sort((left, right) => left.distance - right.distance);
  let targetDistance = direction * (thetaDeg - input.startAngle);
  if (isClosedPolarSweep(input.startAngle, input.endAngle)) {
    targetDistance = ((targetDistance % sweepSpan) + sweepSpan) % sweepSpan;
    const extended = [
      {
        angle: skeleton[skeleton.length - 1].angle - sweep,
        distance: skeleton[skeleton.length - 1].distance - sweepSpan,
      },
      ...skeleton,
      { angle: skeleton[0].angle + sweep, distance: skeleton[0].distance + sweepSpan },
    ];

    for (let index = 0; index < extended.length - 1; index += 1) {
      const start = extended[index];
      const end = extended[index + 1];
      if (targetDistance < start.distance - DEFAULT_EPSILON || targetDistance > end.distance + DEFAULT_EPSILON) {
        continue;
      }

      const span = end.distance - start.distance;
      if (span <= DEFAULT_EPSILON) return null;

      return { startAngle: start.angle, endAngle: end.angle, ratio: (targetDistance - start.distance) / span };
    }

    return null;
  }

  const first = skeleton[0];
  const last = skeleton[skeleton.length - 1];
  const startIndex =
    targetDistance <= first.distance
      ? 0
      : targetDistance >= last.distance
        ? skeleton.length - 2
        : skeleton.findIndex(
            (entry, index) => index < skeleton.length - 1 && targetDistance <= skeleton[index + 1].distance,
          );
  if (startIndex < 0) return null;

  const start = skeleton[startIndex];
  const end = skeleton[startIndex + 1];
  const span = end.distance - start.distance;
  if (span <= DEFAULT_EPSILON) return null;

  return { startAngle: start.angle, endAngle: end.angle, ratio: (targetDistance - start.distance) / span };
};

/** 归一化二维向量；退化向量返回 null */
const normalizePolarVector = (vector: readonly [number, number]): readonly [number, number] | null => {
  const length = Math.hypot(vector[0], vector[1]);
  return length <= DEFAULT_EPSILON ? null : [vector[0] / length, vector[1] / length];
};

/** 直弦段沿数值角度增加方向的屏幕单位切向 */
const polarChordTangent = (
  input: InputPolarCoordinate,
  segment: PolarChordSegment,
): readonly [number, number] | null => {
  const start = polarPoint(input.center, segment.startAngle, 1);
  const end = polarPoint(input.center, segment.endAngle, 1);
  if (start === null || end === null) return null;

  const numericDirection = Math.sign(segment.endAngle - segment.startAngle);

  return normalizePolarVector([(end[0] - start[0]) * numericDirection, (end[1] - start[1]) * numericDirection]);
};

/** 极坐标投影在映射后参数处的局部切向，尖点不选择任意一侧 */
const polarTangentAt = (
  input: InputPolarCoordinate,
  role: DimensionRole,
  values: ReadonlyArray<number>,
): Position | null => {
  const [theta, radius] = values;
  if (!Number.isFinite(theta) || !Number.isFinite(radius)) return null;
  if (role === 'x' && Math.abs(radius) <= DEFAULT_EPSILON) return null;
  if (input.interpolation === PolarInterpolation.Chord && input.primary.step > 0) {
    const segment = polarChordSegmentOf(input, theta);
    if (segment) {
      if (role === 'y') {
        const start = pointAtArcAngle([0, 0], 1, segment.startAngle);
        const end = pointAtArcAngle([0, 0], 1, segment.endAngle);
        return [start[0] + (end[0] - start[0]) * segment.ratio, start[1] + (end[1] - start[1]) * segment.ratio];
      }
      if (role !== 'x') return null;
      const tangent = polarChordTangent(input, segment);
      if (!tangent) return null;
      if (Math.abs(segment.ratio) <= DEFAULT_EPSILON || Math.abs(segment.ratio - 1) <= DEFAULT_EPSILON) {
        const delta = Math.abs(segment.endAngle - segment.startAngle) * 1e-5;
        const before = polarChordSegmentOf(input, theta - delta);
        const after = polarChordSegmentOf(input, theta + delta);
        const left = before && polarChordTangent(input, before);
        const right = after && polarChordTangent(input, after);
        if (!left || !right || Math.hypot(left[0] - right[0], left[1] - right[1]) > DEFAULT_EPSILON) return null;
      }
      return [tangent[0] * Math.sign(radius), tangent[1] * Math.sign(radius)];
    }
  }
  const radians = (theta * Math.PI) / 180;
  if (role === 'x') return [-radius * Math.sin(radians), radius * Math.cos(radians)];
  if (role === 'y') return [Math.cos(radians), Math.sin(radians)];
  return null;
};

/** 直弦段背离圆心的屏幕单位法向 */
const polarChordOutwardNormal = (
  input: InputPolarCoordinate,
  segment: PolarChordSegment,
): readonly [number, number] | null => {
  const start = polarPoint(input.center, segment.startAngle, 1);
  const end = polarPoint(input.center, segment.endAngle, 1);
  if (start === null || end === null) return null;

  const edge = [end[0] - start[0], end[1] - start[1]] as const;
  const candidate = normalizePolarVector([edge[1], -edge[0]]);
  if (candidate === null) return null;

  const midpoint = [(start[0] + end[0]) / 2 - input.center[0], (start[1] + end[1]) / 2 - input.center[1]] as const;
  const orientation = midpoint[0] * candidate[0] + midpoint[1] * candidate[1] >= 0 ? 1 : -1;

  return [candidate[0] * orientation, candidate[1] * orientation];
};

/** 取得角度顶点两侧可能参与 containment 的直弦段 */
const polarChordSegmentsAround = (input: InputPolarCoordinate, thetaDeg: number): ReadonlyArray<PolarChordSegment> => {
  const sampleOffset = Math.max(DEFAULT_EPSILON * 10, Math.abs(input.endAngle - input.startAngle) * 1e-9);
  const segments: Array<PolarChordSegment> = [];

  for (const sampleAngle of [thetaDeg, thetaDeg - sampleOffset, thetaDeg + sampleOffset]) {
    const segment = polarChordSegmentOf(input, sampleAngle);
    if (
      segment !== null &&
      !segments.some(
        existing =>
          Math.abs(existing.startAngle - segment.startAngle) <= DEFAULT_EPSILON &&
          Math.abs(existing.endAngle - segment.endAngle) <= DEFAULT_EPSILON,
      )
    ) {
      segments.push(segment);
    }
  }

  return segments;
};

/** 把 Point 的屏幕法向 extent 保守换算为离散 chord role 单位 */
const polarChordGlyphExtentInRoleUnits = (
  input: InputPolarCoordinate,
  role: DimensionRole,
  mappedRoles: ReadonlyArray<number>,
  screenExtent: number,
): number | null => {
  const [thetaDeg, radius] = mappedRoles;
  if (!Number.isFinite(thetaDeg) || !Number.isFinite(radius)) return null;

  const segments = polarChordSegmentsAround(input, thetaDeg);
  if (segments.length === 0) return null;

  const roleExtents = segments.flatMap(segment => {
    const start = polarPoint(input.center, segment.startAngle, role === 'x' ? radius : 1);
    const end = polarPoint(input.center, segment.endAngle, role === 'x' ? radius : 1);
    if (start === null || end === null) return [];
    if (role === 'x') {
      const chordLength = Math.hypot(end[0] - start[0], end[1] - start[1]);
      const angleSpan = Math.abs(segment.endAngle - segment.startAngle);

      return chordLength <= DEFAULT_EPSILON || angleSpan <= DEFAULT_EPSILON
        ? []
        : [(screenExtent * angleSpan) / chordLength];
    }

    if (role === 'y') {
      const outwardNormal = polarChordOutwardNormal(input, segment);
      if (outwardNormal === null) return [];

      const radialVector = [start[0] - input.center[0], start[1] - input.center[1]] as const;
      const screenUnitsPerRoleUnit = Math.abs(radialVector[0] * outwardNormal[0] + radialVector[1] * outwardNormal[1]);

      return screenUnitsPerRoleUnit <= DEFAULT_EPSILON ? [] : [screenExtent / screenUnitsPerRoleUnit];
    }

    return [];
  });

  return roleExtents.length === 0 ? null : Math.max(...roleExtents);
};

/** 离散 chord 模式把类别间合成角度投影到相邻结构顶点的屏幕直线 */
const projectPolarChord = (input: InputPolarCoordinate, thetaDeg: number, radius: number): Position | null => {
  const segment = polarChordSegmentOf(input, thetaDeg);
  if (segment === null) return null;

  const start = polarPoint(input.center, segment.startAngle, radius);
  const end = polarPoint(input.center, segment.endAngle, radius);
  if (start === null || end === null) return null;

  return [start[0] + (end[0] - start[0]) * segment.ratio, start[1] + (end[1] - start[1]) * segment.ratio];
};

/**
 * 创建二维极坐标运行时坐标帧
 * @description 角度按屏幕 y 向下、`0°` 指向 `+x`、`90°` 指向 `+y` 的约定投影，并支持 `sector` 与直弦 `contour` 单元投影
 * @param input 已解析的圆心、内外半径、角度范围、插值模式、角向骨架与位置比例尺
 * @returns 二维极坐标运行时坐标帧
 */
export const createPolarCoordinate = (input: InputPolarCoordinate): PolarCoordinateFrame => {
  const projectPolar = (thetaDeg: number, radius: number): Position | null =>
    polarPoint(input.center, thetaDeg, radius);

  const mapRoles = (values: ReadonlyArray<unknown>): ReadonlyArray<number> | null => {
    const theta = input.primary.coordinate(values[0]);
    const radius = input.secondary.coordinate(values[1]);
    return Number.isFinite(theta) && Number.isFinite(radius) ? [theta, radius] : null;
  };

  const projectMappedRoles = (values: ReadonlyArray<number>): Position | null => {
    const [thetaDeg, radius] = values;
    if (input.interpolation === PolarInterpolation.Chord && input.primary.step > 0) {
      return projectPolarChord(input, thetaDeg, radius) ?? projectPolar(thetaDeg, radius);
    }

    return projectPolar(thetaDeg, radius);
  };

  const project = (angleValue: unknown, radiusValue: unknown): Position | null => {
    const mapped = mapRoles([angleValue, radiusValue]);
    return mapped === null ? null : projectMappedRoles(mapped);
  };

  return {
    type: BuiltinPlotCoordinate.Polar2D,
    roles: ['x', 'y'],
    center: input.center,
    innerRadius: input.innerRadius,
    outerRadius: input.outerRadius,
    startAngle: input.startAngle,
    endAngle: input.endAngle,
    interpolation: input.interpolation,
    angularSkeleton: input.angularSkeleton,
    primary: input.primary,
    secondary: input.secondary,
    roleScales: { x: input.primary, y: input.secondary },
    project,
    projectRoles: values => project(values[0], values[1]),
    mapRoles,
    projectMappedRoles,
    projectSegment: (from, to) => {
      if (from[0] === to[0]) {
        const start = projectMappedRoles(from);
        const end = projectMappedRoles(to);
        return start && end ? [start, end] : null;
      }
      const angles =
        input.interpolation === PolarInterpolation.Polar
          ? Array.from(
              { length: RETIKZ_POLAR_SEGMENT_SAMPLES + 2 },
              (_, index) => from[0] + ((to[0] - from[0]) * index) / (RETIKZ_POLAR_SEGMENT_SAMPLES + 1),
            )
          : polarSegmentAngles(input.angularSkeleton, from[0], to[0]);
      const points: Array<Position> = [];
      for (const angle of angles) {
        const ratio = (angle - from[0]) / (to[0] - from[0]);
        const point = projectMappedRoles([angle, from[1] + (to[1] - from[1]) * ratio]);
        if (!point) return null;
        points.push(point);
      }
      return points;
    },
    tangentAt: (role, values) => polarTangentAt(input, role, values),
    placementBoundary: {
      isCyclic: role => role === 'x' && isClosedPolarSweep(input.startAngle, input.endAngle),
      unitNormal: (role, mappedRoles) => {
        const theta = mappedRoles[0];
        if (!Number.isFinite(theta)) return null;
        if (input.interpolation === PolarInterpolation.Chord && input.primary.step > 0) {
          const segment = polarChordSegmentOf(input, theta);
          if (segment !== null) {
            if (role === 'x') return polarChordTangent(input, segment);
            if (role === 'y') return polarChordOutwardNormal(input, segment);
            return null;
          }
        }

        const radians = (theta * Math.PI) / 180;
        if (role === 'x') return [-Math.sin(radians), Math.cos(radians)];
        if (role === 'y') return [Math.cos(radians), Math.sin(radians)];

        return null;
      },
      glyphExtentInRoleUnits: (role, mappedRoles, screenExtent) => {
        if (input.interpolation === PolarInterpolation.Chord && input.primary.step > 0) {
          const chordExtent = polarChordGlyphExtentInRoleUnits(input, role, mappedRoles, screenExtent);
          if (chordExtent !== null) return chordExtent;
        }

        if (role === 'y') return screenExtent;
        if (role !== 'x') return null;

        const radius = Math.abs(mappedRoles[1]);
        if (!Number.isFinite(radius) || radius <= screenExtent) return null;

        return (Math.asin(screenExtent / radius) * 180) / Math.PI;
      },
    },
    projectPolar,
    projectCell: (cell, options) => {
      const [startAngle, endAngle] = cellInterval(cell, 'x');
      const [innerRadius, outerRadius] = cellInterval(cell, 'y');
      const pull = options?.pull ?? 0;
      const center = pull === 0 ? input.center : pointAtArcAngle(input.center, pull, (startAngle + endAngle) / 2);
      const interpolation = options?.interpolation ?? input.interpolation;
      if (options?.connection !== 'straight' && interpolation === PolarInterpolation.Polar) {
        return { kind: 'sector', center, innerRadius, outerRadius, startAngle, endAngle };
      }

      const fullSweep = options?.connection !== 'straight' && isClosedPolarSweep(startAngle, endAngle);
      const angles =
        options?.connection === 'straight'
          ? [startAngle, endAngle]
          : fullSweep
            ? [...input.angularSkeleton].sort((a, b) => (startAngle <= endAngle ? a - b : b - a))
            : polarSegmentAngles(input.angularSkeleton, startAngle, endAngle);
      if ((fullSweep && angles.length < 3) || (!fullSweep && angles.length < 2)) {
        return { kind: 'contour', points: [] };
      }

      const collapsedInnerBoundary = Math.abs(innerRadius) <= DEFAULT_EPSILON;
      const projectBoundary = (angle: number, radius: number): Position | null => {
        const point = projectMappedRoles([angle, radius]);
        return point ? [point[0] + center[0] - input.center[0], point[1] + center[1] - input.center[1]] : null;
      };
      const innerPoints = collapsedInnerBoundary
        ? fullSweep
          ? []
          : [center]
        : angles.map(angle => projectBoundary(angle, innerRadius));
      const points = [
        ...innerPoints,
        ...[...angles].reverse().map(angle => projectBoundary(angle, outerRadius)),
      ].filter((point): point is Position => point !== null);

      return { kind: 'contour', points };
    },
  };
};

/**
 * 将固定半径的极坐标边界下沉为 Core Path 步骤序列
 * @description `polar` 模式生成精确圆或圆弧步骤；`chord` 模式沿 `frame.angularSkeleton` 生成折线，闭合跨度在至少有 3 个方向时自动闭合
 * @param frame 二维极坐标帧
 * @param radius 目标半径（用户坐标单位）
 * @param interpolation 连接模式，默认取 `frame.interpolation`
 * @param angleSpan 起止角度范围（度），默认取 `[frame.startAngle, frame.endAngle]`
 * @returns 路径步骤序列；顶点数不足或无法投影时返回 `null`
 */
export const polarFixedRadiusSteps = (
  frame: PolarCoordinateFrame,
  radius: number,
  interpolation: PolarInterpolation = frame.interpolation,
  angleSpan: readonly [number, number] = [frame.startAngle, frame.endAngle],
): Array<IRStep> | null => {
  const [startAngle, endAngle] = angleSpan;
  if (interpolation === PolarInterpolation.Polar) {
    if (isClosedPolarSweep(startAngle, endAngle)) {
      return [
        { type: 'step', kind: 'move', to: frame.center },
        { type: 'step', kind: 'circlePath', radius },
      ];
    }

    const start = frame.projectPolar(startAngle, radius);
    if (start === null) return null;

    return [
      { type: 'step', kind: 'move', to: start },
      {
        type: 'step',
        kind: 'arc',
        startAngle,
        endAngle,
        radius,
        center: frame.center,
      },
    ];
  }

  const closed = isClosedPolarSweep(startAngle, endAngle);
  const angles = frame.angularSkeleton.filter(angle =>
    endAngle >= startAngle
      ? angle >= startAngle - DEFAULT_EPSILON && angle <= endAngle + DEFAULT_EPSILON
      : angle <= startAngle + DEFAULT_EPSILON && angle >= endAngle - DEFAULT_EPSILON,
  );
  if ((closed && angles.length < 3) || (!closed && angles.length < 2)) return null;

  const points = angles
    .map(angle => frame.projectPolar(angle, radius))
    .filter((point): point is Position => point !== null);
  if ((closed && points.length < 3) || (!closed && points.length < 2)) return null;

  const steps: Array<IRStep> = [
    { type: 'step', kind: 'move', to: points[0] },
    ...points.slice(1).map((point): IRStep => ({ type: 'step', kind: 'line', to: point })),
  ];
  if (closed) steps.push({ type: 'step', kind: 'cycle' });

  return steps;
};

/**
 * 一维极坐标运行时坐标帧
 * @description 用单一角向 scale 把 x 角色投影到固定半径的圆周上；它不提供 cell 几何投影能力
 */
export type Polar1DCoordinateFrame = {
  /** 判别字段：1D 极坐标圆周 */
  type: typeof BuiltinPlotCoordinate.Polar1D;
  /** 一维坐标帧不提供绘图区背景、边框和区域锚点 */
  supportsPlotArea: false;
  /** 位置角色序（[angle]，单通道；x→angle 别名取值） */
  roles: ReadonlyArray<DimensionRole>;
  /** 圆心（屏幕坐标） */
  center: Position;
  /** 固定圆周半径（user units，= radius 占比 × outerRadius） */
  radius: number;
  /** 角向起始角（度，角向 range 起） */
  startAngle: number;
  /** 角向终止角（度，角向 range 止） */
  endAngle: number;
  /** 角向 scale 是否连续（linear / time）；连续才在段内插值采样 */
  continuousAngle: boolean;
  /** angle 位置 scale（range = [startAngle, endAngle] 度） */
  primary: PositionScale;
  /** 按通用 coordinate contract 暴露 x role 的位置 scale */
  roleScales: Partial<Record<DimensionRole, PositionScale>>;
  /** 把已映射的极坐标对 (θ 度, r user units) 换算成屏幕点（非有限 → null） */
  projectPolar: (thetaDeg: number, radius: number) => Position | null;
  /** 投影别名（2 入参形态，secondary 忽略）：等价 projectRoles([angleValue]) */
  project: (primaryValue: unknown, secondaryValue: unknown) => Position | null;
  /** N 通道投影：roles 长度 1，传 [angleValue] → projectPolar(angleScale(angleValue), radius)；非有限 → null */
  projectRoles: (values: ReadonlyArray<unknown>) => Position | null;
  /** 原始 angle 值经 position scale 映射 */
  mapRoles: (values: ReadonlyArray<unknown>) => ReadonlyArray<number> | null;
  /** 已映射 angle 投影到固定半径圆周 */
  projectMappedRoles: (values: ReadonlyArray<number>) => Position | null;
  /** 一维极坐标 role-space containment 边界度量 */
  placementBoundary: NonNullable<CoordinateFrame['placementBoundary']>;
  /** 映射后角色递增时的屏幕切向 */
  tangentAt?: CoordinateFrame['tangentAt'];
  /** 沿坐标几何连接映射位置 */
  projectSegment: NonNullable<CoordinateFrame['projectSegment']>;
};

/** 创建一维极坐标运行时坐标帧所需的已解析参数 */
export type InputPolar1DCoordinate = {
  /** 圆心（屏幕坐标） */
  center: Position;
  /** 固定圆周半径（user units） */
  radius: number;
  /** 角向起始角（度） */
  startAngle: number;
  /** 角向终止角（度） */
  endAngle: number;
  /** 角向 scale 是否连续 */
  continuousAngle: boolean;
  /** angle 位置 scale */
  primary: PositionScale;
};

/**
 * 创建一维极坐标运行时坐标帧
 * @description 单一 `x` 角色映射为角向并投影到固定半径的圆周上；一维坐标无面积单元语义，不提供 `projectCell`
 * @param input 已解析的圆心、固定半径、角度范围、连续性标记与角向比例尺
 * @returns 一维极坐标运行时坐标帧
 */
export const createPolar1DCoordinate = (input: InputPolar1DCoordinate): Polar1DCoordinateFrame => {
  const projectPolar = (thetaDeg: number, radius: number): Position | null =>
    polarPoint(input.center, thetaDeg, radius);

  const mapRoles = (values: ReadonlyArray<unknown>): ReadonlyArray<number> | null => {
    const theta = input.primary.coordinate(values[0]);
    return Number.isFinite(theta) ? [theta] : null;
  };

  const projectMappedRoles = (values: ReadonlyArray<number>): Position | null => projectPolar(values[0], input.radius);

  const projectRoles = (values: ReadonlyArray<unknown>): Position | null => {
    const mapped = mapRoles(values);
    return mapped === null ? null : projectMappedRoles(mapped);
  };

  return {
    type: BuiltinPlotCoordinate.Polar1D,
    supportsPlotArea: false,
    roles: ['x'],
    center: input.center,
    radius: input.radius,
    startAngle: input.startAngle,
    endAngle: input.endAngle,
    continuousAngle: input.continuousAngle,
    primary: input.primary,
    roleScales: { x: input.primary },
    projectPolar,
    project: primaryValue => projectRoles([primaryValue]),
    projectRoles,
    mapRoles,
    projectMappedRoles,
    projectSegment: (from, to) => {
      const angles = input.continuousAngle
        ? Array.from(
            { length: RETIKZ_POLAR_SEGMENT_SAMPLES + 2 },
            (_, index) => from[0] + ((to[0] - from[0]) * index) / (RETIKZ_POLAR_SEGMENT_SAMPLES + 1),
          )
        : polarSegmentAngles(
            input.primary.domain().map(value => input.primary.coordinate(value)),
            from[0],
            to[0],
          );
      const points: Array<Position> = [];
      for (const angle of angles) {
        const point = projectMappedRoles([angle]);
        if (!point) return null;
        points.push(point);
      }
      return points;
    },
    tangentAt: (role, values) => {
      if (role !== 'x' || !Number.isFinite(values[0]) || Math.abs(input.radius) <= DEFAULT_EPSILON) return null;
      const radians = (values[0] * Math.PI) / 180;
      return [-input.radius * Math.sin(radians), input.radius * Math.cos(radians)];
    },
    placementBoundary: {
      isCyclic: role => role === 'x' && isClosedPolarSweep(input.startAngle, input.endAngle),
      unitNormal: (role, mappedRoles) => {
        if (role !== 'x') return null;
        const radians = (mappedRoles[0] * Math.PI) / 180;
        return [-Math.sin(radians), Math.cos(radians)];
      },
      glyphExtentInRoleUnits: (role, _mappedRoles, screenExtent) => {
        if (role !== 'x' || input.radius <= screenExtent) return null;
        return (Math.asin(screenExtent / input.radius) * 180) / Math.PI;
      },
    },
  };
};

/** 一行数据在极坐标 scale 输出空间中的顶点：θ（度）+ r（user units） */
export type PolarVertex = {
  /** 尺度映射后的极角，单位为度 */
  theta: number;
  /** 尺度映射后的径向距离 */
  radius: number;
};

/**
 * 在连续角向极坐标输出空间 `[theta, radius]` 中对相邻顶点进行段内线性插值，并投影为屏幕弧点序列
 * @description 适用于极坐标弧线插值模式；分类角轴的相邻类别应保持直弦连接。顶点数少于 2 时直接返回各顶点的投影点
 * @param frame 二维极坐标帧
 * @param vertices 按顺序排列的极坐标顶点列表
 * @param options 可选配置；`closed: true` 时自动补全回到首顶点的闭合段
 * @returns 采样并投影后的屏幕坐标点列表
 */
export const densifyPolarSegments = (
  frame: PolarCoordinateFrame,
  vertices: ReadonlyArray<PolarVertex>,
  options?: { closed?: boolean },
): Array<Position> => {
  if (vertices.length < 2) {
    return vertices.map(v => frame.projectPolar(v.theta, v.radius)).filter((p): p is Position => p !== null);
  }

  const sampledVertices = [...vertices];
  if (options?.closed) {
    const first = vertices[0];
    const last = vertices[vertices.length - 1];
    let closureTheta = first.theta;
    if (isClosedPolarSweep(frame.startAngle, frame.endAngle)) {
      if (frame.endAngle > frame.startAngle) {
        while (closureTheta <= last.theta + DEFAULT_EPSILON) closureTheta += 360;
      } else {
        while (closureTheta >= last.theta - DEFAULT_EPSILON) closureTheta -= 360;
      }
    }

    sampledVertices.push({ theta: closureTheta, radius: first.radius });
  }

  const points: Array<Position> = [];
  const first = frame.projectPolar(sampledVertices[0].theta, sampledVertices[0].radius);
  if (first) points.push(first);

  for (let i = 1; i < sampledVertices.length; i += 1) {
    const a = sampledVertices[i - 1];
    const b = sampledVertices[i];

    // 段内中间点 + 段终点：t 从 1/(N+1) 走到 1（含终点）
    for (let step = 1; step <= RETIKZ_POLAR_SEGMENT_SAMPLES + 1; step += 1) {
      const t = step / (RETIKZ_POLAR_SEGMENT_SAMPLES + 1);
      const theta = a.theta + (b.theta - a.theta) * t;
      const radius = a.radius + (b.radius - a.radius) * t;
      const point = frame.projectPolar(theta, radius);
      if (point) points.push(point);
    }
  }

  return points;
};
