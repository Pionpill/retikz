import type { IRArrayCell } from '@retikz/standard/collection';
import type { FC } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { CellMarkerProps } from '../cell';
import { invalidCellAuthoring } from '../cell';

/**
 * `ArrayItem` 单元格标记组件的属性，用于声明单个数组格子的内容、标识与局部样式或布局覆盖
 * @description `text` 与 `children` 互斥；两者同时省略时生成空单元格，提供 `children` 时必须恰好产生一个可绘制图形。`id` 用于标识单元格边框区域，`style` 与 `layout` 会覆盖 `Array` 上的对应默认设置
 */
export type ArrayItemProps = CellMarkerProps<IRArrayCell['layout']>;

/**
 * 在 `Array` 中以 JSX 方式声明单个数组单元格的标记组件，由父级 `Array` 统一收集并转换为单元格输入
 * @description 必须作为 `Array` 的直属子节点使用（允许通过 `Fragment` 分组）
 * @throws {RetikzStandardError} 脱离直属 `Array` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const ArrayItem: FC<ArrayItemProps> = () => invalidCellAuthoring('ArrayItem must be a direct child of Array.');
ArrayItem.displayName = StandardDisplayName.ArrayItem;
