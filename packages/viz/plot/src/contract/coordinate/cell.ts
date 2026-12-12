import type { Position } from '@retikz/math';
import { boundsOf, centerOfBounds, pointAtArcAngle } from '@retikz/math';

import { RetikzPlotError } from '../../error';
import type { DimensionRole } from './types';

/** polar 段内采样：相邻顶点间在 [θ, r] 空间插入的固定中间点数（每段定额，连续角轴弯弧） */
export const RETIKZ_POLAR_SEGMENT_SAMPLES = 16;

/**
 * 正交 cell（scale 输出空间的一段 primary 带 × 一段 secondary 区间）
 * @description 区间类 mark（interval / sector / rect）的坐标系无关描述：cartesian primary=x 像素带 [lo,hi]、
 *   secondary=y 像素 [base,value]；polar primary=角度带 [start°,end°]、secondary=半径 [inner,outer]。
 *   frame.projectCell 把它投影成 CellGeometry。区间端点不要求有序（投影方各自处理方向 / swap）
 */
export type Cell = {
  /** 按位置角色记录的输出区间；各坐标系只读取自己声明的 roles */
  intervals: Partial<Record<DimensionRole, [number, number]>>;
};

/**
 * 坐标帧投影正交单元（`Cell`）得到的几何形态
 * @description 笛卡尔坐标系产出轴对齐矩形 `rect`，极坐标系产出环形扇区 `sector`，曲线或自定义坐标系通过密采样产出闭合轮廓 `contour`
 */
export type CellGeometry =
  | {
      /** 轴对齐矩形投影 */
      kind: 'rect';
      /** 投影后矩形中心的屏幕坐标 */
      position: Position;
      /** 投影后矩形的完整宽度 */
      width: number;
      /** 投影后矩形的完整高度 */
      height: number;
    }
  | {
      /** 环形扇区投影 */
      kind: 'sector';
      /** 环形扇区圆心的屏幕坐标 */
      center: Position;
      /** 环形扇区的内侧半径 */
      innerRadius: number;
      /** 环形扇区的外侧半径 */
      outerRadius: number;
      /** 扇区起始角，单位为度 */
      startAngle: number;
      /** 扇区终止角，单位为度 */
      endAngle: number;
    }
  | {
      /** 密采样闭合轮廓投影 */
      kind: 'contour';
      /** 按边界顺序排列的屏幕坐标顶点 */
      points: Array<Position>;
    };

/**
 * 读取正交单元在指定位置角色上的输出空间区间
 * @param cell 正交单元描述
 * @param role 需要读取的坐标角色名
 * @returns 该角色对应的 `[start, end]` 输出区间
 * @throws {RetikzPlotError} 当 `cell.intervals` 缺少指定角色区间时抛出
 */
export const cellInterval = (cell: Cell, role: DimensionRole): [number, number] => {
  const interval = cell.intervals[role];
  if (interval === undefined) throw new RetikzPlotError(`plot: cell is missing "${role}" interval`);
  return interval;
};

/**
 * 计算轮廓顶点集的轴对齐包围盒（AABB）中心
 * @param points 按边界顺序排列的轮廓顶点列表
 * @returns 包围盒中心坐标；顶点少于 3 个或无法形成有效包围盒时返回 `null`
 */
export const contourAabbCenter = (points: ReadonlyArray<Position>): Position | null => {
  if (points.length < 3) return null;

  const bounds = boundsOf(points);
  return bounds === undefined ? null : centerOfBounds(bounds);
};

/**
 * 计算单元几何形态的锚点屏幕位置
 * @description 矩形返回中心，扇区返回中角与中径处坐标，轮廓返回 AABB 中心；不可渲染的退化轮廓返回 `null`
 * @param geometry 投影后的单元几何形态
 * @returns 锚点屏幕坐标；无法渲染时返回 `null`
 */
export const cellGeometryAnchor = (geometry: CellGeometry): Position | null => {
  if (geometry.kind === 'rect') return geometry.position;
  if (geometry.kind === 'sector') {
    const midAngle = (geometry.startAngle + geometry.endAngle) / 2;
    const midRadius =
      (Math.min(geometry.innerRadius, geometry.outerRadius) + Math.max(geometry.innerRadius, geometry.outerRadius)) / 2;

    return pointAtArcAngle(geometry.center, midRadius, midAngle);
  }

  return contourAabbCenter(geometry.points);
};

/**
 * 判断投影后的单元几何形态是否可渲染为有效图元
 * @param geometry 投影后的单元几何形态
 * @returns 矩形与扇区恒返回 `true`，轮廓顶点不少于 3 个时返回 `true`
 */
export const isRenderableCellGeometry = (geometry: CellGeometry): boolean =>
  geometry.kind !== 'contour' || geometry.points.length >= 3;

/** `densifyCellContour` 的采样选项，指定曲线轴与角色键映射 */
export type DensifyCellContourOptions = {
  /**
   * 主输出区间所在的角色名
   * @default 'x'
   */
  primaryRole?: DimensionRole;
  /**
   * 次输出区间所在的角色名
   * @default 'y'
   */
  secondaryRole?: DimensionRole;
  /** 主轴边是否为曲线；为 `true` 时按 `RETIKZ_POLAR_SEGMENT_SAMPLES` 细分，否则每边 1 段 */
  curvedPrimary?: boolean;
  /** 次轴边是否为曲线；为 `true` 时按 `RETIKZ_POLAR_SEGMENT_SAMPLES` 细分，否则每边 1 段 */
  curvedSecondary?: boolean;
};

/**
 * 将正交单元的四条边密采样并投影为闭合轮廓顶点环，供曲线或自定义坐标帧在 `projectCell` 中使用
 * @description 依次沿底、右、顶、左四边采样并跳过非有限投影点；每条边只输出不含起点的中间点与终点，避免相邻边重复顶点
 * @param cell 正交单元描述
 * @param projectFn 将输出空间 `(primary, secondary)` 投影为屏幕坐标的函数；返回 `null` 时跳过该点
 * @param options 指定主次角色名及各轴是否按曲线细分
 * @returns 按边界顺序排列的闭合轮廓顶点列表
 */
export const densifyCellContour = (
  cell: Cell,
  projectFn: (primary: number, secondary: number) => Position | null,
  options?: DensifyCellContourOptions,
): Array<Position> => {
  const [p0, p1] = cellInterval(cell, options?.primaryRole ?? 'x');
  const [s0, s1] = cellInterval(cell, options?.secondaryRole ?? 'y');
  const primarySegments = options?.curvedPrimary ? RETIKZ_POLAR_SEGMENT_SAMPLES + 1 : 1;
  const secondarySegments = options?.curvedSecondary ? RETIKZ_POLAR_SEGMENT_SAMPLES + 1 : 1;
  const points: Array<Position> = [];

  // 沿某条边在 (primary, secondary) 输出空间线性走，逐点投影；只推「不含起点」的中间点 + 终点
  const walk = (from: [number, number], to: [number, number], segments: number): void => {
    for (let step = 1; step <= segments; step += 1) {
      const t = step / segments;
      const primary = from[0] + (to[0] - from[0]) * t;
      const secondary = from[1] + (to[1] - from[1]) * t;
      const point = projectFn(primary, secondary);
      if (point) points.push(point);
    }
  };

  // 底边（s0，primary p0→p1）→ 右边（p1，secondary s0→s1）→ 顶边（s1，primary p1→p0）→ 左边（p0，secondary s1→s0）
  walk([p0, s0], [p1, s0], primarySegments);
  walk([p1, s0], [p1, s1], secondarySegments);
  walk([p1, s1], [p0, s1], primarySegments);
  walk([p0, s1], [p0, s0], secondarySegments);

  return points;
};
