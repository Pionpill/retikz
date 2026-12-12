import type { IRPosition, PathCommand } from '@retikz/core';
import { point } from '@retikz/math';
import { strictObject } from 'zod';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../errors';
import { defineRibbonCap } from './cap-define';
import type { RibbonCapContext, RibbonCapDefinition, RibbonCapGeometry } from './cap-types';
import { RibbonArcCapSchema } from './schema';

/**
 * 将端帽局部坐标映射到路径局部坐标系
 * @param context 端帽构造上下文，提供端面中点及局部基向量
 * @param x 沿 `outward` 方向的局部偏移量（user units）
 * @param y 沿 `sectionAxis` 方向的局部偏移量（user units）
 * @returns 路径局部坐标系中的二维位置
 */
const capPoint = (context: RibbonCapContext, x: number, y: number): IRPosition => [
  context.center[0] + context.outward[0] * x + context.sectionAxis[0] * y,
  context.center[1] + context.outward[1] * x + context.sectionAxis[1] * y,
];

/**
 * 构造单条直线封口的端帽几何，并沿外向平移两侧接点
 * @param context 端帽构造上下文
 * @param extension 端面沿 `outward` 外延的距离（user units）
 * @returns 包含起止点直线命令与外延位移的端帽几何结果
 */
const straightCap = (context: RibbonCapContext, extension: number): RibbonCapGeometry => {
  const half = context.width / 2;
  const sign = context.endpoint === 'end' ? 1 : -1;

  return {
    extension,
    commands: [
      { kind: 'move', to: capPoint(context, extension, sign * half) },
      { kind: 'line', to: capPoint(context, extension, -sign * half) },
    ],
  };
};

/**
 * 构造经过端面左右接点的圆弧端帽几何，保留精确的圆弧路径命令
 * @param context 端帽构造上下文
 * @param center 路径局部坐标系中的圆心位置
 * @param radius 圆弧半径（user units）
 * @param long 是否选取两接点之间的长弧（优弧）；当扫掠角恰为半圆时始终朝 `outward` 方向凸出
 * @returns 外延位移为 `0`、由起点移动与圆弧命令组成的端帽几何结果
 * @throws 当端面宽度为 `0` 或圆心与半径无法衔接两侧接点时抛出 `RetikzExtensionError`（错误码 `GeometryInvalid`）；当内部端面起止命令缺失目标坐标时抛出 `RetikzExtensionError`（错误码 `PipelineInvariant`）
 */
const circularCap = (
  context: RibbonCapContext,
  center: IRPosition,
  radius: number,
  long: boolean,
): RibbonCapGeometry => {
  if (context.width === 0)
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: 'Ribbon arc cap requires a nonzero width.',
      details: { endpoint: context.endpoint },
    });

  const endpoints = straightCap(context, 0).commands;
  const from = endpoints[0];
  const to = endpoints[1];
  if (!('to' in from) || !('to' in to))
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.PipelineInvariant,
      message: 'Missing cap endpoints.',
      details: {},
    });

  const tolerance = Math.max(0.01, radius * 1e-4);
  if (
    Math.abs(point.distance(center, from.to) - radius) > tolerance ||
    Math.abs(point.distance(center, to.to) - radius) > tolerance
  ) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: 'Ribbon arc cap radius must reach both side points.',
      details: { endpoint: context.endpoint, radius },
    });
  }

  const start = Math.atan2(from.to[1] - center[1], from.to[0] - center[0]);
  const end = Math.atan2(to.to[1] - center[1], to.to[0] - center[0]);
  let sweep = Math.atan2(Math.sin(end - start), Math.cos(end - start));
  if (Math.abs(Math.abs(sweep) - Math.PI) < 1e-8) {
    const middle = start + sweep / 2;
    if (Math.cos(middle) * context.outward[0] + Math.sin(middle) * context.outward[1] < 0) sweep = -sweep;
  } else if (long) sweep += sweep > 0 ? -2 * Math.PI : 2 * Math.PI;

  const commands: Array<PathCommand> = [
    from,
    { kind: 'arc', center, radius, startAngle: (start * 180) / Math.PI, endAngle: ((start + sweep) * 180) / Math.PI },
  ];

  return { extension: 0, commands };
};

/** 内置平直（`butt`）端帽定义，直接在端面位置以直线连接流带两侧，不向外延伸 */
export const buttRibbonCapDefinition = defineRibbonCap({
  name: 'butt',
  paramsSchema: strictObject({}),
  resolve: context => straightCap(context, 0),
});

/** 内置方形（`square`）端帽定义，沿端点外向延伸半个端面宽度后以直线封口 */
export const squareRibbonCapDefinition = defineRibbonCap({
  name: 'square',
  paramsSchema: strictObject({}),
  resolve: context => straightCap(context, context.width / 2),
});

/** 内置半圆（`round`）端帽定义，以端面中点为圆心、半宽为半径向外绘制半圆弧；宽度为 `0` 时退化为平直端帽 */
export const roundRibbonCapDefinition = defineRibbonCap({
  name: 'round',
  paramsSchema: strictObject({}),
  resolve: context =>
    context.width === 0 ? straightCap(context, 0) : circularCap(context, context.center, context.width / 2, false),
});

/** 内置圆弧（`arc`）端帽定义，按 `RibbonArcCapSchema` 指定的局部圆心、半径与扫掠范围绘制圆弧端帽 */
export const arcRibbonCapDefinition = defineRibbonCap({
  name: 'arc',
  paramsSchema: RibbonArcCapSchema,
  resolve: context =>
    circularCap(
      context,
      capPoint(context, ...context.params.center),
      context.params.radius,
      context.params.sweep === 'long',
    ),
});

/** 内置的流带端帽定义集合，包含 `butt`、`square`、`round` 与 `arc` 四种端帽 */
export const extensionRibbonCapDefinitions: ReadonlyArray<RibbonCapDefinition> = [
  buttRibbonCapDefinition,
  squareRibbonCapDefinition,
  roundRibbonCapDefinition,
  arcRibbonCapDefinition,
];
