import type { IROverlayLayoutItem } from '@retikz/layout';
import { RetikzLayoutError, RetikzLayoutErrorCode } from '@retikz/layout';
import type { FC } from 'react';

import { LayoutDisplayName } from '../display-name';
import type { LayoutItemChildSource } from './types';

/** 对联合类型各分支分别剔除由组件托管的 `child`、`key` 与 `kind` 字段 */
type OverlayLayoutItemAuthoringProps<TItem> = TItem extends unknown ? Omit<TItem, 'child' | 'key' | 'kind'> : never;

/** `OverlayLayoutItem` 的组件属性，包含叠放子项的对齐或绝对定位模式、偏移、层级、尺寸参与策略及外边距配置，以及内容来源 */
export type OverlayLayoutItemProps = OverlayLayoutItemAuthoringProps<IROverlayLayoutItem> &
  Readonly<{
    /** 当前子项在叠放布局容器内的稳定标识，对应 IR 的 `key` 字段；省略时由布局引擎按位置自动生成，不会读取 React 保留的 `key` 属性 */
    itemKey?: string;
  }> &
  LayoutItemChildSource;

/**
 * 声明叠放布局的单个直属子项，必须作为 `OverlayLayout` 的直接子元素使用
 * @description 通过 `children` 传入恰好一个可绘制 JSX 元素，或通过 `ir` 直接传入已构建的 Core IR 节点，
 * 并在属性上配置该子项的对齐或定位模式、偏移量、绘制层级与容器尺寸参与策略
 * @throws {RetikzLayoutError} 被直接渲染在 `OverlayLayout` 之外时抛出
 */
export const OverlayLayoutItem: FC<OverlayLayoutItemProps> = () => {
  throw new RetikzLayoutError({
    code: RetikzLayoutErrorCode.AuthoringInvalid,
    message: 'OverlayLayoutItem must be a direct child of OverlayLayout or InspectOverlayLayout',
    details: { component: 'OverlayLayoutItem' },
  });
};

OverlayLayoutItem.displayName = LayoutDisplayName.OverlayLayoutItem;
