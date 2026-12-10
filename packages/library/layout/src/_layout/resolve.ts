import { resolveBoxSpacing } from '@retikz/core';

import type { LayoutInsets } from './geometry';
import { LayoutContainerBoxSchema } from './schema';
import type { IRLayoutAxisSize, IRLayoutContainerBox } from './schema';

const DEFAULT_LAYOUT_BOX_SIZE = LayoutContainerBoxSchema.shape.size.parse(undefined);
const DEFAULT_LAYOUT_OVERFLOW = LayoutContainerBoxSchema.shape.overflow.parse(undefined);

/** 已展开双轴策略和盒模型的容器配置 */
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

/** 为容器补全双轴策略并展开 padding；不修改作者 Source */
export const resolveLayoutContainerBox = (source: IRLayoutContainerBox): CanonicalLayoutContainerBox => ({
  size: {
    x: source.size?.x ?? DEFAULT_LAYOUT_BOX_SIZE.x,
    y: source.size?.y ?? DEFAULT_LAYOUT_BOX_SIZE.y,
  },
  padding: resolveBoxSpacing(source.padding, 0),
  overflow: source.overflow ?? DEFAULT_LAYOUT_OVERFLOW,
});
