import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { CellMarkerProps } from '../cell';
import { invalidCellAuthoring } from '../cell';

/** `MapEntry` 映射条目标记组件的属性，用于包裹单条键值记录的键与值槽位 */
export type MapEntryProps = {
  /** 当前条目的子节点，必须恰好包含一个 `MapKey` 和一个 `MapValue`（两者书写顺序不限，允许通过 `Fragment` 分组） */
  children: ReactNode;
};

/**
 * `MapKey` 键单元格标记组件的属性，用于声明键侧的纯文本或单个图形内容、标识及局部样式与布局覆盖
 * @description `text` 与 `children` 互斥；两者同时省略时生成空单元格，提供 `children` 时必须恰好产生一个可绘制图形
 */
export type MapKeyProps = CellMarkerProps;

/**
 * `MapValue` 值单元格标记组件的属性，用于声明值侧的纯文本或单个图形内容、标识及局部样式与布局覆盖
 * @description `text` 与 `children` 互斥；两者同时省略时生成空单元格，提供 `children` 时必须恰好产生一个可绘制图形
 */
export type MapValueProps = CellMarkerProps;

/**
 * 在 `Map` 中以 JSX 方式声明单条键值对记录的标记组件，由父级 `Map` 统一收集
 * @description 必须作为 `Map` 的直属子节点使用（允许通过 `Fragment` 分组），且内部必须恰好包含一个 `MapKey` 与一个 `MapValue`
 * @throws {RetikzStandardError} 脱离直属 `Map` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const MapEntry: FC<MapEntryProps> = () => invalidCellAuthoring('MapEntry must be a direct child of Map.');

/**
 * 在 `MapEntry` 中声明键单元格内容的标记组件
 * @description 必须作为 `MapEntry` 的直属子节点使用（允许通过 `Fragment` 分组），且每条 `MapEntry` 中只能出现一次
 * @throws {RetikzStandardError} 脱离直属 `MapEntry` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const MapKey: FC<MapKeyProps> = () => invalidCellAuthoring('MapKey must be a direct child of MapEntry.');

/**
 * 在 `MapEntry` 中声明值单元格内容的标记组件
 * @description 必须作为 `MapEntry` 的直属子节点使用（允许通过 `Fragment` 分组），且每条 `MapEntry` 中只能出现一次
 * @throws {RetikzStandardError} 脱离直属 `MapEntry` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const MapValue: FC<MapValueProps> = () => invalidCellAuthoring('MapValue must be a direct child of MapEntry.');
MapEntry.displayName = StandardDisplayName.MapEntry;
MapKey.displayName = StandardDisplayName.MapKey;
MapValue.displayName = StandardDisplayName.MapValue;
