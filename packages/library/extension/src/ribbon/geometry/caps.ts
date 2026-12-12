import { commandEndpoint, commandArcStart } from '@retikz/core';
import type { IRPosition, PathCommand } from '@retikz/core';
import { point, vector2 } from '@retikz/math';
import type { Vector2 } from '@retikz/math';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../../errors';
import type { RibbonCapDefinition } from '../cap-types';
import type { IRRibbonCap } from '../schema';
import { commandBoundsPoints } from './commands';
import type { RibbonCrossSection } from './types';

/** 端点端帽解析后的几何信息与两侧边衔接坐标 */
export type RibbonEndpointGeometry = {
  /** 延伸位移之前的原始端面中点坐标 */
  center: IRPosition;
  /** 垂直于端面并指向带状区域外部的单位向量 */
  outward: Vector2;
  /** 应用端帽外延距离后，与左侧轮廓边衔接的端点坐标 */
  left: IRPosition;
  /** 应用端帽外延距离后，与右侧轮廓边衔接的端点坐标 */
  right: IRPosition;
  /** 连接左右侧接点以构成端帽外形的开放路径命令序列 */
  commands: Array<PathCommand>;
};

/**
 * 根据注册表中的端帽定义解析指定端点的端帽几何并校验接点连续性
 * @description 会先根据端面轴向与中心线切向确定端面外向法向量，调用端帽定义解析参数并生成路径，
 * 再校验延伸距离的有限性、首尾接点与两侧边的对齐情况以及圆弧段的连通性
 * @param input 端帽解析输入，包含端点位置 `endpoint`、端面横截面 `section`、端帽配置 `cap`、端帽注册表 `registry` 与坐标取整函数 `round`
 * @returns 包含原始端面中点、外向单位向量、延伸后两侧接点及端帽路径命令的几何结果
 * @throws 当端帽名称未注册、参数校验失败，或生成的端帽路径不连续、接点不匹配、包含非法几何时抛出 `RetikzExtensionError`
 */
export const resolveEndpointCap = (input: {
  /** 待解析的端点位置 */
  endpoint: 'start' | 'end';
  /** 该端点处的原始横截面几何 */
  section: RibbonCrossSection;
  /** 端点采用的端帽名称与参数配置 */
  cap: IRRibbonCap;
  /** 当前编译上下文可用的端帽定义注册表 */
  registry: ReadonlyMap<string, RibbonCapDefinition>;
  /** 统一处理输出坐标精度的取整函数 */
  round: (value: number) => number;
}): RibbonEndpointGeometry => {
  const { endpoint, section, cap, registry, round } = input;
  const definition = registry.get(cap.name);
  if (definition === undefined)
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.ResolveInvalid,
      message: `Unknown Ribbon cap '${cap.name}' at ${endpoint}.cap.`,
      details: { endpoint, name: cap.name },
    });

  const center: IRPosition = [(section.left[0] + section.right[0]) / 2, (section.left[1] + section.right[1]) / 2];
  const sectionAxis = section.axis;
  let outward: Vector2 = vector2.normal(sectionAxis);
  const dot = outward[0] * section.tangent[0] + outward[1] * section.tangent[1];
  if ((endpoint === 'start' && dot > 0) || (endpoint === 'end' && dot < 0)) outward = [-outward[0], -outward[1]];

  try {
    const params = definition.paramsSchema.parse(cap.params ?? {});
    const geometry = definition.resolve({ endpoint, center, sectionAxis, outward, width: section.width, params });
    if (!Number.isFinite(geometry.extension))
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.GeometryInvalid,
        message: 'Ribbon cap extension must be finite.',
        details: {},
      });

    const shift = (position: IRPosition): IRPosition => [
      round(position[0] + outward[0] * geometry.extension),
      round(position[1] + outward[1] * geometry.extension),
    ];
    const left = shift(section.left);
    const right = shift(section.right);
    const commands = [...geometry.commands];
    const first = commands[0];
    const last = commands.at(-1);
    const expectedFrom = endpoint === 'end' ? left : right;
    const expectedTo = endpoint === 'end' ? right : left;
    const same = (a: IRPosition, b: IRPosition): boolean => round(a[0]) === round(b[0]) && round(a[1]) === round(b[1]);
    const lastPoint = last === undefined ? null : commandEndpoint(last);
    if (
      commands.length === 0 ||
      first.kind !== 'move' ||
      lastPoint === null ||
      !same(first.to, expectedFrom) ||
      !same(lastPoint, expectedTo) ||
      commands.slice(1).some(command => command.kind === 'move' || command.kind === 'close')
    ) {
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.GeometryInvalid,
        message: 'Ribbon cap must be a single open chain joining its side points.',
        details: {},
      });
    }

    commandBoundsPoints(commands);
    let cursor = first.to;

    for (const command of commands.slice(1)) {
      if (command.kind === 'arc' || command.kind === 'ellipseArc') {
        const start = commandArcStart(command);
        if (point.distance(start, cursor) > 0.01)
          throw new RetikzExtensionError({
            code: RetikzExtensionErrorCode.GeometryInvalid,
            message: 'Ribbon cap arc is disconnected.',
            details: {},
          });
      }

      cursor = commandEndpoint(command) ?? cursor;
    }

    return { center, outward, left, right, commands };
  } catch (cause) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: `Ribbon ${endpoint} cap '${cap.name}' failed at ${endpoint}.cap: ${cause instanceof Error ? cause.message : String(cause)}`,
      details: { endpoint, name: cap.name, path: `${endpoint}.cap` },
      cause,
    });
  }
};
