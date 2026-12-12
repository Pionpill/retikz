import type { IRPosition, PathCommand } from '@retikz/core';
import { isPositionTuple, polar } from '@retikz/core';
import type { CurveSegment, CurveSegmentSample, Vector2 } from '@retikz/math';
import { curve, point, vector2 } from '@retikz/math';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';
import type { IRRibbonDirection } from '../schema';
import type { RibbonSegment, InputRibbonSegment } from './types';

/** 粗略估算单段曲线是否为零长度时使用的固定折线分段数 */
const LENGTH_SUBDIVISIONS = 16;

/**
 * 将方向向量归一化为单位向量
 * @param vector 待归一化的二维方向向量
 * @param source 方向来源描述，用于在报错信息中指明端点或配置位置
 * @returns 归一化后的单位方向向量
 * @throws 当向量为零向量或包含非有限数值时抛出 `RetikzExtensionError`
 */
const normalizeVector = (vector: Vector2, source: string): Vector2 => {
  const normalized = vector2.normalizeOrNull(vector);
  if (normalized === null) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: `Ribbon ${source} direction must be a finite nonzero vector.`,
      details: { source, vector },
    });
  }

  return normalized;
};

/**
 * 将端点方向声明解析为端面的单位轴向量
 * @description 支持角度值（单位为度）、二维方向向量以及不依赖命名原点的极坐标位置
 * @param direction 端点的显式横截面方向声明
 * @param source 方向来源标识（如 `'start'` 或 `'end'`），用于错误提示
 * @returns 归一化后的端面单位轴向量
 * @throws 当方向为零向量、包含非有限数值，或极坐标使用了字符串原点时抛出 `RetikzExtensionError`
 */
export const directionToSectionAxis = (direction: IRRibbonDirection, source: string): Vector2 => {
  if (typeof direction === 'number') {
    return vector2.fromAngleDegrees(direction);
  }

  if (isPositionTuple(direction)) {
    return normalizeVector(direction, source);
  }

  let vector: Vector2;
  try {
    vector = polar.toPosition(direction);
  } catch (cause) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: `Ribbon ${source} direction PolarPosition cannot use a string origin; use an angle or explicit vector instead.`,
      details: { source },
      cause,
    });
  }
  return normalizeVector(vector, source);
};

/**
 * 通过固定步数折线采样粗略估算单段曲线长度，用于过滤退化为零长度的曲线段
 * @param sampleAt 按 0 到 1 参数采样曲线点的函数
 * @returns 估算得到的折线总长度
 */
const estimateLength = (sampleAt: (t: number) => CurveSegmentSample): number => {
  let total = 0;
  let prev = sampleAt(0).point;

  for (let i = 1; i <= LENGTH_SUBDIVISIONS; i += 1) {
    const curr = sampleAt(i / LENGTH_SUBDIVISIONS).point;
    total += point.distance(prev, curr);
    prev = curr;
  }

  return total;
};

/**
 * 将单条开放路径命令序列转换为带状路径中心线的分段输入
 * @description 仅接受单条开放子路径，零长度的退化线段会被自动跳过
 * @param commands 由核心路径物化服务生成的结构化路径命令序列
 * @param source 路径来源标识，用于错误提示，默认 `'centerline'`
 * @returns 按原路径顺序排列的非零长度中心线段输入列表
 * @throws 当路径未以 `move` 开头、包含多个 `move` 子路径或出现 `close` 闭合命令时抛出 `RetikzExtensionError`
 */
export const commandsToSegmentInputs = (
  commands: ReadonlyArray<PathCommand>,
  source = 'centerline',
): Array<InputRibbonSegment> => {
  const assertCursor = (cursor: IRPosition | undefined, command: PathCommand): IRPosition => {
    if (cursor !== undefined) return cursor;

    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: `Ribbon centerline command "${command.kind}" has no current point; start with a move step.`,
      details: { command: command.kind },
    });
  };

  const inputs: Array<InputRibbonSegment> = [];
  let cursor: IRPosition | undefined;
  let moveCount = 0;

  for (const command of commands) {
    switch (command.kind) {
      case 'move':
        moveCount += 1;
        if (moveCount > 1) {
          throw new RetikzExtensionError({
            code: RetikzExtensionErrorCode.GeometryInvalid,
            message: `Ribbon ${source} must be a single open subpath; multiple move commands are not supported.`,
            details: { moveCount, source },
          });
        }

        cursor = command.to;
        break;
      case 'line': {
        const from = assertCursor(cursor, command);
        const to = command.to;
        if (point.distance(from, to) > 0) inputs.push({ kind: 'line', from, to });
        cursor = to;
        break;
      }
      case 'quad': {
        const from = assertCursor(cursor, command);
        const sampleAt = (t: number): CurveSegmentSample =>
          curve.sampleAt({ kind: 'quadraticBezier', from, control: command.control, to: command.to }, t);
        if (estimateLength(sampleAt) > 0) {
          inputs.push({ kind: 'quad', from, control: command.control, to: command.to });
        }

        cursor = command.to;
        break;
      }
      case 'cubic': {
        const from = assertCursor(cursor, command);
        const sampleAt = (t: number): CurveSegmentSample =>
          curve.sampleAt(
            { kind: 'cubicBezier', from, control1: command.control1, control2: command.control2, to: command.to },
            t,
          );
        if (estimateLength(sampleAt) > 0) {
          inputs.push({
            kind: 'cubic',
            from,
            control1: command.control1,
            control2: command.control2,
            to: command.to,
          });
        }

        cursor = command.to;
        break;
      }
      case 'arc': {
        assertCursor(cursor, command);
        const sampleAt = (t: number): CurveSegmentSample =>
          curve.sampleAt(
            {
              kind: 'arc',
              center: command.center,
              radius: command.radius,
              startAngleDeg: command.startAngle,
              endAngleDeg: command.endAngle,
            },
            t,
          );
        if (estimateLength(sampleAt) > 0) {
          inputs.push({
            kind: 'arc',
            center: command.center,
            radius: command.radius,
            startAngle: command.startAngle,
            endAngle: command.endAngle,
            to: sampleAt(1).point,
          });
        }

        cursor = sampleAt(1).point;
        break;
      }
      case 'ellipseArc': {
        assertCursor(cursor, command);
        const sampleAt = (t: number): CurveSegmentSample =>
          curve.sampleAt(
            {
              kind: 'ellipseArc',
              center: command.center,
              radiusX: command.radiusX,
              radiusY: command.radiusY,
              startAngleDeg: command.startAngle,
              endAngleDeg: command.endAngle,
            },
            t,
          );
        if (estimateLength(sampleAt) > 0) {
          inputs.push({
            kind: 'ellipseArc',
            center: command.center,
            radiusX: command.radiusX,
            radiusY: command.radiusY,
            startAngle: command.startAngle,
            endAngle: command.endAngle,
            to: sampleAt(1).point,
          });
        }

        cursor = sampleAt(1).point;
        break;
      }
      case 'close':
        throw new RetikzExtensionError({
          code: RetikzExtensionErrorCode.GeometryInvalid,
          message: `Ribbon ${source} must be open; close/cycle is not supported.`,
          details: { command: command.kind, source },
        });
    }
  }

  return inputs;
};

/**
 * 将中心线段输入转换为几何数学库可采样的曲线段对象
 * @description 保留原有端点、控制点与圆弧角度参数，仅将字段命名适配为 `CurveSegment` 格式
 * @param input 待转换的中心线段输入
 * @returns 对应几何类型的 `CurveSegment` 对象
 */
export const segmentInputToCurve = (input: InputRibbonSegment): CurveSegment => {
  if (input.kind === 'line') return input;
  if (input.kind === 'quad') return { ...input, kind: 'quadraticBezier' };
  if (input.kind === 'cubic') return { ...input, kind: 'cubicBezier' };

  return { ...input, startAngleDeg: input.startAngle, endAngleDeg: input.endAngle };
};

/**
 * 将中心线段输入列表构建为支持按参数和按弧长采样的中心线段集合
 * @description 为每段曲线预先计算近似弧长并绑定等弧长采样方法，同时过滤掉近似长度为零的退化段
 * @param inputs 中心线段输入列表
 * @returns 可用于后续采样与横截面计算的中心线段数组
 */
export const segmentInputsToSegments = (inputs: ReadonlyArray<InputRibbonSegment>): Array<RibbonSegment> =>
  inputs
    .map(input => {
      const geometry = segmentInputToCurve(input);
      const length = curve.approximateLength(geometry);

      return {
        sampleAt: (t: number) => curve.sampleAt(geometry, t),
        sampleAtDistance: (distance: number) =>
          curve.sampleAt(geometry, curve.parameterAtDistance(geometry, distance, { totalLength: length })),
        length,
      };
    })
    .filter(segment => segment.length > 0);

/**
 * 按距起点的累计弧长在整条中心线上采样位置与单位切向量
 * @description 会定位目标弧长所在的中心线段，并换算为该线段内的局部弧长进行采样；超出总弧长时落到末段终点
 * @param segments 按路径顺序排列的非空中心线段列表
 * @param totalLength 整条中心线的总弧长
 * @param target 距中心线起点的目标累计弧长
 * @returns 目标弧长处的采样点坐标与单位切向量
 */
export const sampleAtDistance = (
  segments: ReadonlyArray<RibbonSegment>,
  totalLength: number,
  target: number,
): CurveSegmentSample => {
  let acc = 0;

  for (const segment of segments) {
    const end = acc + segment.length;
    if (target <= end || segment === segments[segments.length - 1]) {
      return segment.sampleAtDistance(target - acc);
    }

    acc = end;
  }

  return segments[segments.length - 1].sampleAt(1);
};

/** 把一条开放路径转换为可采样中心线时所需的命令及错误来源标识 */
type InputCommandSegments = {
  /** 用于提取中心线段的结构化路径命令 */
  commands: ReadonlyArray<PathCommand>;
  /** 错误诊断中标识中心线来源的名称 */
  source: string;
};

/**
 * 从开放路径命令序列构建可采样的带状路径中心线段及总弧长
 * @description 依次校验开放路径结构、过滤零长度段并计算各段与整体弧长
 * @param input 包含路径命令列表 `commands` 与错误来源标识 `source` 的输入对象
 * @returns 包含各中心线段 `segments` 与总弧长 `totalLength` 的结果对象
 * @throws 当路径不满足单条开放子路径要求，或总弧长非正、非有限时抛出 `RetikzExtensionError`
 */
export const segmentsFromCommands = ({
  commands,
  source,
}: InputCommandSegments): { segments: Array<RibbonSegment>; totalLength: number } => {
  const inputs = commandsToSegmentInputs(commands, source);
  const segments = segmentInputsToSegments(inputs);
  const totalLength = segments.reduce((sum, segment) => sum + segment.length, 0);
  if (!Number.isFinite(totalLength) || totalLength <= 0) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: `Ribbon ${source} has zero length; at least one nonzero segment is required.`,
      details: source === 'centerline' ? { totalLength } : { source, totalLength },
    });
  }

  return { segments, totalLength };
};
