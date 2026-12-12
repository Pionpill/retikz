import type { DataRecord } from '@retikz/data';

import type { Cell, CoordinateFrame } from '../../../contract';
import { cellGeometryAnchor, hasProjectCell } from '../../../contract';
import type { IRPlotMark } from '../../../schemas';
import { roleValues, fixedRoleValue, mapMarkRoles } from './roles';

/**
 * 按坐标系位置角色将单行图元位置投影为屏幕锚点坐标
 * @param mark 图元声明
 * @param row 当前数据行；独立实例可为 `undefined`
 * @param frame 当前运行时坐标帧
 * @returns 投影后的屏幕坐标；无法投影时返回 `null`
 */
export const roleAnchor = (
  mark: IRPlotMark,
  row: DataRecord | undefined,
  frame: CoordinateFrame,
): [number, number] | null => {
  const values = roleValues(mark, row, frame);
  if (!frame.roles.some(role => typeof fixedRoleValue(mark, role) === 'object')) return frame.projectRoles(values);
  const mapped = mapMarkRoles(mark, values, frame);
  return mapped === null ? null : (frame.projectMappedRoles?.(mapped) ?? null);
};

/**
 * 将逻辑正交单元经坐标帧投影为几何后提取锚点屏幕坐标
 * @param cell 正交单元描述；为 `null` 时返回 `null`
 * @param frame 当前运行时坐标帧
 * @returns 可连接锚点的屏幕坐标；坐标系不支持单元投影或单元不可渲染时返回 `null`
 */
export const cellAnchor = (cell: Cell | null, frame: CoordinateFrame): [number, number] | null => {
  if (cell === null || !hasProjectCell(frame)) return null;
  return cellGeometryAnchor(frame.projectCell(cell));
};
