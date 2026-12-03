import { DEFAULT_EPSILON } from '../constants';
import type { Position } from '../primitives';
import { vector2 } from '../primitives';

/** 两条无限直线求交参数 */
export type InputLineLine = {
  /** 第一条直线上的第一个点 */
  a1: Position;
  /** 第一条直线上的第二个点 */
  a2: Position;
  /** 第二条直线上的第一个点 */
  b1: Position;
  /** 第二条直线上的第二个点 */
  b2: Position;
};

/** 直线与圆求交参数 */
export type InputLineCircle = {
  /** 直线起点 */
  origin: Position;
  /** 直线方向，不要求单位化 */
  direction: Position;
  /** 圆心 */
  center: Position;
  /** 圆半径 */
  radius: number;
};

/** 两圆求交参数 */
export type InputCircleCircle = {
  /** 第一个圆心 */
  centerA: Position;
  /** 第一个圆半径 */
  radiusA: number;
  /** 第二个圆心 */
  centerB: Position;
  /** 第二个圆半径 */
  radiusB: number;
};

/**
 * 计算两条无限直线的交点
 * @param input 两条直线各自的两个定义点
 * @returns 唯一交点坐标；两直线平行或共线时返回 `null`
 */
const lineLine = ({ a1, a2, b1, b2 }: InputLineLine): Position | null => {
  const da: Position = [a2[0] - a1[0], a2[1] - a1[1]];
  const db: Position = [b2[0] - b1[0], b2[1] - b1[1]];
  const det = vector2.cross(da, db);
  if (Math.abs(det) < DEFAULT_EPSILON) return null;

  const dx = b1[0] - a1[0];
  const dy = b1[1] - a1[1];
  const t = (dx * db[1] - dy * db[0]) / det;

  return [a1[0] + da[0] * t, a1[1] + da[1] * t];
};

/**
 * 计算无限直线与圆的交点
 * @description 直线由 `origin` 与 `direction` 定义（`direction` 无需单位化）；相切时返回两个重合点，由调用方按需去重
 * @param input 直线原点、方向与圆心、半径
 * @returns 交点数组（0 个或 2 个点）；方向退化或无交点时返回空数组
 */
const lineCircle = ({ origin, direction, center, radius }: InputLineCircle): Array<Position> => {
  const ox = origin[0] - center[0];
  const oy = origin[1] - center[1];
  const a = direction[0] * direction[0] + direction[1] * direction[1];
  if (a <= DEFAULT_EPSILON * DEFAULT_EPSILON) return [];

  const b = 2 * (ox * direction[0] + oy * direction[1]);
  const c = ox * ox + oy * oy - radius * radius;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return [];

  const discriminantRoot = Math.sqrt(discriminant);
  const intersections: Array<Position> = [];

  for (const lineParameter of [(-b - discriminantRoot) / (2 * a), (-b + discriminantRoot) / (2 * a)]) {
    intersections.push([origin[0] + direction[0] * lineParameter, origin[1] + direction[1] * lineParameter]);
  }

  return intersections;
};

/**
 * 计算两个圆的交点
 * @description 同心、内含或相离时返回空数组；外切或内切时返回两个重合点，由调用方按需去重
 * @param input 两个圆各自的圆心和半径
 * @returns 交点数组（0 个或 2 个点）
 */
const circleCircle = ({ centerA, radiusA, centerB, radiusB }: InputCircleCircle): Array<Position> => {
  const dx = centerB[0] - centerA[0];
  const dy = centerB[1] - centerA[1];
  const d = Math.hypot(dx, dy);
  if (
    d < DEFAULT_EPSILON ||
    d > radiusA + radiusB + DEFAULT_EPSILON ||
    d < Math.abs(radiusA - radiusB) - DEFAULT_EPSILON
  ) {
    return [];
  }

  const a = (radiusA * radiusA - radiusB * radiusB + d * d) / (2 * d);
  const h2 = radiusA * radiusA - a * a;
  const h = h2 > 0 ? Math.sqrt(h2) : 0;
  const mx = centerA[0] + (a * dx) / d;
  const my = centerA[1] + (a * dy) / d;
  const rx = (-dy * h) / d;
  const ry = (dx * h) / d;

  return [
    [mx + rx, my + ry],
    [mx - rx, my - ry],
  ];
};

/**
 * 计算两条线段的交点
 * @description 含端点接触；平行、共线（含重叠）或不相交时返回 `null`
 * @param input 两条线段各自的端点
 * @returns 唯一交点坐标；不相交或共线时返回 `null`
 */
const segmentSegment = ({ a1, a2, b1, b2 }: InputLineLine): Position | null => {
  const da: Position = [a2[0] - a1[0], a2[1] - a1[1]];
  const db: Position = [b2[0] - b1[0], b2[1] - b1[1]];
  const det = vector2.cross(da, db);
  if (Math.abs(det) < DEFAULT_EPSILON) return null;

  const dx = b1[0] - a1[0];
  const dy = b1[1] - a1[1];
  const t = (dx * db[1] - dy * db[0]) / det;
  const u = (dx * da[1] - dy * da[0]) / det;
  if (t < -DEFAULT_EPSILON || t > 1 + DEFAULT_EPSILON || u < -DEFAULT_EPSILON || u > 1 + DEFAULT_EPSILON) return null;

  return [a1[0] + da[0] * t, a1[1] + da[1] * t];
};

/**
 * 基础几何求交运算集（直线、圆与线段），统一返回交点坐标
 * @description 射线与圆弧求交返回沿射线的标量参数数组，请使用 `intersectRayWithArc`
 */
export const intersect = { lineLine, lineCircle, circleCircle, segmentSegment };
