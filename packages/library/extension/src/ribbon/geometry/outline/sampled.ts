import type { IRPosition, PathCommand } from '@retikz/core';
import type { Vector2 } from '@retikz/math';
import { curve, point } from '@retikz/math';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../../errors';
import type { RibbonCapDefinition } from '../../cap-types';
import type { RibbonAlignment } from '../../constants';
import type { IRRibbonCap } from '../../schema';
import type { RibbonEndpointGeometry } from '../caps';
import { resolveEndpointCap } from '../caps';
import { sampleAtDistance } from '../centerline';
import { commandBoundsPoints, reverseCommands } from '../commands';
import type { RibbonCrossSection, RibbonSegment } from '../types';
import { ribbonCrossSection } from './cross-section';

/** 采样并拼接带状轮廓所需的中心线、宽度、端帽与分段参数 */
type InputOutlineCommands = {
  /** 按路径顺序连接的可采样中心线段列表 */
  segments: ReadonlyArray<RibbonSegment>;
  /** 全部中心线段累计得到的总弧长 */
  totalLength: number;
  /** 沿弧长均匀采样的目标点数，包含起点与终点 */
  sampleCount: number;
  /** 接收 0 到 1 归一化弧长位置并返回带宽的求值函数 */
  widthAt: (offset: number) => number;
  /** 可选的起终点显式端面轴向覆盖 */
  endpointAxes: {
    /** 起点横截面的显式单位轴向 */
    start?: Vector2;
    /** 终点横截面的显式单位轴向 */
    end?: Vector2;
  };
  /** 带状区域相对中心线的对齐方式 */
  align: RibbonAlignment;
  /** 起点端帽的名称与参数配置 */
  startEndpointCap: IRRibbonCap;
  /** 终点端帽的名称与参数配置 */
  endEndpointCap: IRRibbonCap;
  /** 当前编译上下文可用的端帽定义注册表 */
  capRegistry: ReadonlyMap<string, RibbonCapDefinition>;
  /** 除均匀采样点外必须强制采样的归一化弧长特征位置，如宽度控制点所在位置 */
  featureOffsets: ReadonlyArray<number>;
  /** 带宽发生阶跃跳变、需要在此切断曲线平滑拟合的归一化弧长位置 */
  jumpOffsets: ReadonlyArray<number>;
  /** 当终点自身发生阶跃宽度变化时，紧邻终点之前区间所保持的带宽值 */
  widthBeforeEnd?: number;
  /** 用于统一最终输出路径坐标精度的取整函数 */
  round: (n: number) => number;
};

/**
 * 将按平滑区间分组的侧边采样点拟合为开放路径命令序列
 * @description 每个分段内部去除极近重复点后，两点之间用直线连接，三点及以上使用 Catmull-Rom 样条转换为三次贝塞尔曲线；
 * 相邻分段之间以直线直接衔接，避免曲线在折角或宽度跳变处产生平滑过冲
 * @param chunks 按平滑区间切分后的侧边轮廓点分组列表
 * @returns 沿该侧边从起点到终点的开放路径命令序列
 */
const sideCommands = (chunks: ReadonlyArray<ReadonlyArray<IRPosition>>): Array<PathCommand> => {
  const commands: Array<PathCommand> = [];

  for (const chunk of chunks) {
    const knots = chunk.filter((position, index) => index === 0 || point.distance(position, chunk[index - 1]) > 1e-10);
    if (knots.length === 0) continue;

    commands.push({ kind: commands.length === 0 ? 'move' : 'line', to: knots[0] });
    if (knots.length === 1) continue;
    if (knots.length === 2) commands.push({ kind: 'line', to: knots[1] });
    else for (const segment of curve.catmullRomToCubic(knots, 1)) commands.push({ kind: 'cubic', ...segment });
  }

  return commands;
};

/**
 * 对中心线进行弧长采样、分段拟合左右侧边并与起终点端帽拼接为闭合带状轮廓
 * @description 会合并均匀采样点、特征位置与中心线接缝，在切向折角或宽度阶跃处拆分平滑区间，
 * 分别用样条拟合左右侧边并与已解析的起终点端帽首尾相接，最后对输出坐标统一取整并提取包围点集
 * @param input 轮廓生成参数，包含中心线段、采样策略、宽度函数、端面轴向、对齐方式、端帽配置与取整函数
 * @returns 包含闭合轮廓命令 `commands`、控制包络点集 `points` 以及起终点端帽几何 `start`、`end` 的结果对象
 * @throws 当中心线接缝处发生 180 度反向折返、横截面或端帽几何非法时抛出 `RetikzExtensionError`
 */
export const outlineCommands = (
  input: InputOutlineCommands,
): {
  commands: Array<PathCommand>;
  points: Array<IRPosition>;
  start: RibbonEndpointGeometry;
  end: RibbonEndpointGeometry;
} => {
  const {
    segments,
    totalLength,
    sampleCount,
    widthAt,
    endpointAxes,
    align,
    round,
    featureOffsets,
    jumpOffsets,
    startEndpointCap,
    capRegistry,
    endEndpointCap,
  } = input;
  const offsets = new Set<number>([0, 1, ...featureOffsets]);

  for (let index = 0; index < sampleCount; index++) offsets.add(index / (sampleCount - 1));
  const breaks = new Set<number>([0, 1, ...jumpOffsets]);
  let lengthBefore = 0;

  for (let index = 0; index < segments.length - 1; index++) {
    lengthBefore += segments[index].length;
    const offset = lengthBefore / totalLength;
    offsets.add(offset);
    const incoming = segments[index].sampleAt(1).tangent;
    const outgoing = segments[index + 1].sampleAt(0).tangent;
    const dot = incoming[0] * outgoing[0] + incoming[1] * outgoing[1];
    if (dot < -1 + 1e-8)
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.GeometryInvalid,
        message: 'Ribbon centerline reverses at a section.',
        details: { offset },
      });

    if (dot < 1 - 1e-8) breaks.add(offset);
  }

  const boundaries = [...breaks].sort((a, b) => a - b);
  const chunks: Array<Array<RibbonCrossSection>> = [];

  for (let index = 1; index < boundaries.length; index++) {
    const from = boundaries[index - 1];
    const to = boundaries[index];
    const local = [...offsets, from, to].filter(offset => offset >= from && offset <= to);
    const sorted = [...new Set(local)].sort((a, b) => a - b);
    chunks.push(
      sorted.map(offset => {
        // 在内部分段边界处向当前区间内侧微偏移采样，以取得单侧切向与带宽，同时保留精确的边界坐标
        const side = offset === from && from > 0 ? 1 : offset === to && to < 1 ? -1 : 0;
        const near = Math.max(0, Math.min(1, offset + side * 1e-9));
        const sample = sampleAtDistance(segments, totalLength, near * totalLength);
        if (near !== offset) sample.point = sampleAtDistance(segments, totalLength, offset * totalLength).point;

        return ribbonCrossSection({
          sample,
          offset,
          widthAt: () => (offset === 1 && input.widthBeforeEnd !== undefined ? input.widthBeforeEnd : widthAt(near)),
          endpointAxes,
          align,
          round,
        });
      }),
    );
  }

  if (input.widthBeforeEnd !== undefined && input.widthBeforeEnd !== widthAt(1)) {
    const sample = sampleAtDistance(segments, totalLength, totalLength);
    chunks.push([ribbonCrossSection({ sample, offset: 1, widthAt, endpointAxes, align, round })]);
  }
  const first = chunks[0][0];
  const lastChunk = chunks[chunks.length - 1];
  const last = lastChunk[lastChunk.length - 1];
  const start = resolveEndpointCap({
    endpoint: 'start',
    section: first,
    cap: startEndpointCap,
    registry: capRegistry,
    round,
  });
  const end = resolveEndpointCap({
    endpoint: 'end',
    section: last,
    cap: endEndpointCap,
    registry: capRegistry,
    round,
  });

  first.left = start.left;
  first.right = start.right;
  last.left = end.left;
  last.right = end.right;

  const left = sideCommands(chunks.map(chunk => chunk.map(section => section.left)));
  const right = reverseCommands(sideCommands(chunks.map(chunk => chunk.map(section => section.right))));
  // 按左侧边、终点端帽、反向右侧边、起点端帽的顺序闭合轮廓；直线型起点端帽由 close 命令直接封口
  const commands: Array<PathCommand> = [
    ...left,
    ...end.commands.slice(1),
    ...right.slice(1),
    ...(start.commands.length === 2 && start.commands[1].kind === 'line' ? [] : start.commands.slice(1)),
    { kind: 'close' },
  ];

  const rounded = commands.map(command => {
    const position = (value: IRPosition): IRPosition => [round(value[0]), round(value[1])];
    if (command.kind === 'move' || command.kind === 'line') return { ...command, to: position(command.to) };
    if (command.kind === 'quad') return { ...command, to: position(command.to), control: position(command.control) };
    if (command.kind === 'cubic')
      return {
        ...command,
        to: position(command.to),
        control1: position(command.control1),
        control2: position(command.control2),
      };

    return command;
  });

  return { commands: rounded, points: commandBoundsPoints(rounded), start, end };
};
