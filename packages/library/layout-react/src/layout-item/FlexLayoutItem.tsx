import type { IRFlexLayoutItem } from '@retikz/layout';
import { RetikzLayoutError, RetikzLayoutErrorCode } from '@retikz/layout';
import type { FC } from 'react';

import { LayoutDisplayName } from '../display-name';
import type { LayoutItemChildSource } from './types';

/** `FlexLayoutItem` 的组件属性，包含弹性子项的基础尺寸、伸缩系数、尺寸上下限、外边距与交叉轴对齐配置，以及内容来源 */
export type FlexLayoutItemProps = Omit<IRFlexLayoutItem, 'child' | 'key' | 'kind'> &
  Readonly<{
    /** 当前子项在弹性布局容器内的稳定标识，对应 IR 的 `key` 字段；省略时由布局引擎按位置自动生成，不会读取 React 保留的 `key` 属性 */
    itemKey?: string;
  }> &
  LayoutItemChildSource;

/**
 * 声明弹性布局的单个直属子项，必须作为 `FlexLayout` 的直接子元素使用
 * @description 通过 `children` 传入恰好一个可绘制 JSX 元素，或通过 `ir` 直接传入已构建的 Core IR 节点，
 * 并在属性上配置该子项的伸缩比例、尺寸范围与对齐方式
 * @throws {RetikzLayoutError} 被直接渲染在 `FlexLayout` 之外时抛出
 */
export const FlexLayoutItem: FC<FlexLayoutItemProps> = () => {
  throw new RetikzLayoutError({
    code: RetikzLayoutErrorCode.AuthoringInvalid,
    message: 'FlexLayoutItem must be a direct child of FlexLayout or InspectFlexLayout',
    details: { component: 'FlexLayoutItem' },
  });
};

FlexLayoutItem.displayName = LayoutDisplayName.FlexLayoutItem;
