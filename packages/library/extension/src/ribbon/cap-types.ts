import type { IRPosition, PathCommand } from '@retikz/core';
import type { JsonObject } from '@retikz/foundation';
import type { Vector2 } from '@retikz/math';
import type { ZodType } from 'zod';

/**
 * 构造流带端帽时传入的端面几何上下文与已解析参数
 * @template TParams 端帽参数的 JSON 对象类型，默认为 `JsonObject`
 */
export type RibbonCapContext<TParams extends JsonObject = JsonObject> = Readonly<{
  /** 当前构造的端点位置，取 `'start'`（起点）或 `'end'`（终点） */
  endpoint: 'start' | 'end';
  /** 路径局部坐标系中的端面中点，尚未叠加 `extension` 位移 */
  center: IRPosition;
  /** 沿端面截面从流带右侧指向左侧的单位方向向量 */
  sectionAxis: Vector2;
  /** 垂直于端面并指向流带外部的单位方向向量 */
  outward: Vector2;
  /** 端面左右两侧接点之间的非负宽度，单位为用户坐标单位（user units） */
  width: number;
  /** 经端帽 `paramsSchema` 校验并解析后的参数对象 */
  params: TParams;
}>;

/** 端帽几何构造结果，描述连接流带两侧的开放路径以及端面外延位移 */
export type RibbonCapGeometry = Readonly<{
  /** 流带左右两侧接点沿 `outward` 方向同步移动的有符号有限距离（user units）；无需外延时返回 `0` */
  extension: number;
  /**
   * 路径局部坐标系中的单条连续开放路径命令序列
   * @description 命令序列必须以 `move` 起始且后续不包含 `move` 或 `close`。两侧接点先沿 `outward` 平移 `extension` 距离；起点端帽须从右接点连向左接点，终点端帽须从左接点连向右接点，首尾坐标需与平移后的接点精确衔接
   */
  commands: ReadonlyArray<PathCommand>;
}>;

/**
 * 内置与自定义流带端帽共用的定义契约，负责参数校验与端帽几何构造
 * @template TParams 端帽参数的 JSON 对象类型，用于关联 `paramsSchema` 与 `resolve`，默认为 `JsonObject`
 */
export type RibbonCapDefinition<TParams extends JsonObject = JsonObject> = Readonly<{
  /** 非空且非纯空白的端帽注册名称，供路径端点的 `start.cap.name` 或 `end.cap.name` 引用 */
  name: string;
  /** 在构造端帽前用于校验和解析 `cap.params` 的参数 schema；作者省略 `cap.params` 时传入空对象 `{}` 解析，可借此提供字段默认值 */
  paramsSchema: ZodType<TParams>;
  /** 根据端面上下文与已解析参数构造连接两侧接点的开放路径，返回值需满足 `RibbonCapGeometry` 的坐标与衔接约束 */
  resolve: (context: RibbonCapContext<TParams>) => RibbonCapGeometry;
}>;
