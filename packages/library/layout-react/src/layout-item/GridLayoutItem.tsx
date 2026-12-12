import type { IRGridLayoutItem } from '@retikz/layout';
import { RetikzLayoutError, RetikzLayoutErrorCode } from '@retikz/layout';
import type { FC } from 'react';

import { LayoutDisplayName } from '../display-name';
import type { LayoutItemChildSource } from './types';

/** `GridLayoutItem` 的组件属性，包含网格子项的行列起点与跨度、外边距及槽位对齐配置，以及内容来源 */
export type GridLayoutItemProps = Omit<IRGridLayoutItem, 'child' | 'key' | 'kind'> &
  Readonly<{
    /** 当前子项在网格布局容器内的稳定标识，对应 IR 的 `key` 字段；省略时由布局引擎按位置自动生成，不会读取 React 保留的 `key` 属性 */
    itemKey?: string;
  }> &
  LayoutItemChildSource;

/**
 * 声明网格布局的单个直属子项，必须作为 `GridLayout` 的直接子元素使用
 * @description 通过 `children` 传入恰好一个可绘制 JSX 元素，或通过 `ir` 直接传入已构建的 Core IR 节点，
 * 并在属性上配置该子项所在的行列位置、跨度及槽位内对齐方式
 * @throws {RetikzLayoutError} 被直接渲染在 `GridLayout` 之外时抛出
 */
export const GridLayoutItem: FC<GridLayoutItemProps> = () => {
  throw new RetikzLayoutError({
    code: RetikzLayoutErrorCode.AuthoringInvalid,
    message: 'GridLayoutItem must be a direct child of GridLayout or InspectGridLayout',
    details: { component: 'GridLayoutItem' },
  });
};

GridLayoutItem.displayName = LayoutDisplayName.GridLayoutItem;
