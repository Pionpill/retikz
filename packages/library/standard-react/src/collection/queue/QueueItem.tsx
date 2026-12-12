import type { IRCell } from '@retikz/standard/collection';
import type { FC } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { CellMarkerProps } from '../cell';
import { invalidCellAuthoring } from '../cell';

/**
 * `QueueItem` 队列单元格标记组件的属性，用于声明单个队列元素的内容、标识与局部样式或布局覆盖
 * @description `text` 与 `children` 互斥；两者同时省略时生成空单元格，提供 `children` 时必须恰好产生一个可绘制图形。`id` 用于标识单元格边框区域，`style` 与 `layout` 会覆盖 `Queue` 上的对应默认设置
 */
export type QueueItemProps = CellMarkerProps<IRCell['layout']>;

/**
 * 在 `Queue` 中以 JSX 方式声明单个队列单元格的标记组件，由父级 `Queue` 统一收集并转换为单元格输入
 * @description 必须作为 `Queue` 的直属子节点使用（允许通过 `Fragment` 分组）
 * @throws {RetikzStandardError} 脱离直属 `Queue` 容器直接渲染时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
export const QueueItem: FC<QueueItemProps> = () => invalidCellAuthoring('QueueItem must be a direct child of Queue.');
QueueItem.displayName = StandardDisplayName.QueueItem;
