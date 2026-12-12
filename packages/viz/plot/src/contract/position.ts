import type { DataRecord } from '@retikz/data';
import { resolveFieldPath } from '@retikz/data';

import { RetikzPlotError } from '../error';
import type { IRPlotPositionInput, IRPlotMark } from '../schemas';
import { pathStepTargets } from './path-step';
import type { PositionScale } from './scale';

/**
 * 从位置输入提取数据字段路径
 * @param input 位置输入（字段引用、常量值或坐标范围边界）
 * @returns 字段引用对应的字段路径；常量、边界或未定义输入返回 `undefined`
 */
export const positionField = (input: IRPlotPositionInput | undefined): string | undefined =>
  input !== undefined && 'field' in input ? input.field : undefined;

/**
 * 读取位置输入在数据空间中的原始值；坐标范围边界无数据值并返回 `undefined`
 * @param input 位置输入
 * @param row 当前数据行；当 `input` 为字段引用时必填
 * @returns 常量值或从数据行解析出的字段值；未定义或边界输入返回 `undefined`
 * @throws {RetikzPlotError} 当 `input` 为字段引用但未传入 `row` 时抛出
 */
export const positionValue = (input: IRPlotPositionInput | undefined, row?: DataRecord): unknown => {
  if (input === undefined || 'edge' in input) return undefined;
  if ('value' in input) return input.value;
  if (row === undefined) throw new RetikzPlotError('Field position requires a row instance');
  return resolveFieldPath(row, input.field);
};

/**
 * 将位置输入映射为坐标角色输出空间中的数值
 * @description 坐标范围边界直接取 `scale.range()` 的起点或终点；字段与常量经比例尺映射
 * @param input 位置输入
 * @param scale 对应坐标角色的有效位置比例尺
 * @param row 当前数据行；字段引用时必填
 * @returns 映射后的角色坐标数值；输入无效时可能为 `NaN`
 */
export const mapPositionInput = (
  input: IRPlotPositionInput | undefined,
  scale: PositionScale,
  row?: DataRecord,
): number =>
  input !== undefined && 'edge' in input
    ? scale.range()[input.edge === 'start' ? 0 : 1]
    : scale.coordinate(positionValue(input, row));

/**
 * 按图元几何结构枚举实际消费的全部位置输入记录
 * @param mark 待检查的图元声明
 * @returns 按角色键组织的位置输入对象列表
 */
export const markPositionInputs = (mark: IRPlotMark): Array<Partial<Record<string, IRPlotPositionInput>>> => {
  if (mark.type === 'path' && mark.encodings.steps !== undefined) {
    return mark.encodings.steps.flatMap(step =>
      pathStepTargets(step).flatMap(({ target }) => ('x' in target ? [target] : [])),
    );
  }
  if (mark.type === 'path' && mark.encodings.from !== undefined) {
    const positions: Array<Partial<Record<string, IRPlotPositionInput>>> = [];
    for (const endpoint of [mark.encodings.from, mark.encodings.to])
      if (!('mark' in endpoint)) positions.push(endpoint);
    return positions;
  }
  const encodings = mark.encodings as
    | {
        position?: Partial<Record<string, IRPlotPositionInput>>;
        from?: Partial<Record<string, IRPlotPositionInput>>;
        to?: Partial<Record<string, IRPlotPositionInput>>;
        bounds?: Partial<Record<string, { from?: IRPlotPositionInput; to?: IRPlotPositionInput }>>;
      }
    | undefined;
  if (mark.type === 'interval') {
    const positions = [encodings?.position ?? {}];
    for (const endpoint of ['from', 'to'] as const) {
      const position: Partial<Record<string, IRPlotPositionInput>> = {};
      for (const [role, bound] of Object.entries(encodings?.bounds ?? {}))
        if (bound?.[endpoint] !== undefined) position[role] = bound[endpoint];
      positions.push(position);
    }
    return positions;
  }
  return encodings?.position === undefined ? [] : [encodings.position];
};
