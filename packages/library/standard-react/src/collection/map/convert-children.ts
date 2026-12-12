import type { ReactElement, ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import type { CellMarkerProps, DrawableCell } from '../cell';
import { collectCellMarkers, invalidCellAuthoring, markerCell } from '../cell';
import { MapEntry, MapKey, MapValue } from './MapMarkers';

/**
 * 从 `Map` 的 JSX 子节点中收集所有 `MapEntry` 条目，并解析每条记录内的 `MapKey` 与 `MapValue` 单元格
 * @description 每条 `MapEntry` 内的 `MapKey` 与 `MapValue` 书写顺序不限，最终统一归入 `{ key, value }` 结构；支持通过 `Fragment` 分组并忽略 `null`、`undefined` 和布尔占位节点
 * @param children `Map` 组件收到的 JSX 子节点
 * @returns 按声明顺序排列的键值中间单元格对列表
 * @throws {RetikzStandardError} `Map` 包含非 `MapEntry` 子节点，或某条 `MapEntry` 包含非法子节点、缺少或重复声明 `MapKey` 与 `MapValue` 时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const collectMapEntries = (children: ReactNode): Array<{ key: DrawableCell; value: DrawableCell }> =>
  collectCellMarkers(children, MapEntry, 'Map').map(entry => {
    let key: DrawableCell | undefined;
    let value: DrawableCell | undefined;
    const visit = (nodes: ReactNode): void =>
      Children.forEach(nodes, child => {
        if (child === null || child === undefined || typeof child === 'boolean') return;
        if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
          visit(child.props.children);
          return;
        }

        if (!isValidElement(child) || (child.type !== MapKey && child.type !== MapValue)) {
          return invalidCellAuthoring('MapEntry accepts only MapKey and MapValue.');
        }

        const cell = markerCell((child as ReactElement<CellMarkerProps>).props);
        if (child.type === MapKey) {
          if (key !== undefined) return invalidCellAuthoring('MapEntry requires exactly one MapKey.');
          key = cell;
        } else {
          if (value !== undefined) return invalidCellAuthoring('MapEntry requires exactly one MapValue.');
          value = cell;
        }
      });
    visit(entry.children);
    if (key === undefined || value === undefined)
      return invalidCellAuthoring('MapEntry requires one MapKey and one MapValue.');

    return { key, value };
  });
