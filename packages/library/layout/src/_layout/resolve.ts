import { resolveBoxSpacing } from '@retikz/core';

import type { LayoutInsets } from './geometry';
import { LayoutContainerBoxSchema } from './schema';
import type { IRLayoutAxisSize, IRLayoutContainerBox } from './schema';

const DEFAULT_LAYOUT_BOX_SIZE = LayoutContainerBoxSchema.shape.size.parse(undefined);
const DEFAULT_LAYOUT_OVERFLOW = LayoutContainerBoxSchema.shape.overflow.parse(undefined);

/** 补全默认策略并展开四边内边距后的规范化布局容器盒模型配置 */
export type CanonicalLayoutContainerBox = Required<Omit<IRLayoutContainerBox, 'size' | 'padding'>> & {
  /** 已补齐两个轴的容器尺寸策略 */
  size: {
    /** 水平轴容器尺寸策略 */
    x: IRLayoutAxisSize;
    /** 垂直轴容器尺寸策略 */
    y: IRLayoutAxisSize;
  };
  /** 已展开为四边数值的容器内边距 */
  padding: LayoutInsets;
};

/**
 * 补全布局容器的默认双轴尺寸策略、溢出策略，并将内边距展开为四边数值
 * @description 未指定轴尺寸策略时默认采用内容驱动尺寸，未指定内边距时四边默认为 `0`，未指定溢出策略时默认为可见
 * @param source 作者声明的布局容器盒模型配置
 * @returns 补全全部默认值并展开内边距后的规范化容器盒模型配置
 */
export const resolveLayoutContainerBox = (source: IRLayoutContainerBox): CanonicalLayoutContainerBox => ({
  size: {
    x: source.size?.x ?? DEFAULT_LAYOUT_BOX_SIZE.x,
    y: source.size?.y ?? DEFAULT_LAYOUT_BOX_SIZE.y,
  },
  padding: resolveBoxSpacing(source.padding, 0),
  overflow: source.overflow ?? DEFAULT_LAYOUT_OVERFLOW,
});
