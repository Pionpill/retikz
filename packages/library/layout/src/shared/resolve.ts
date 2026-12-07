import { resolveBoxSpacing } from '@retikz/core';

import { LayoutContainerBoxSchema } from './schema';
import type { IRLayoutContainerBox } from './types';

/** 已展开双轴策略和盒模型的容器配置 */
export type CanonicalLayoutContainerBox = Required<Omit<IRLayoutContainerBox, 'size' | 'padding'>> & {
  /** 已补齐两个轴的容器尺寸策略 */
  size: Required<NonNullable<IRLayoutContainerBox['size']>>;
  /** 已展开为四边数值的容器内边距 */
  padding: ReturnType<typeof resolveBoxSpacing>;
};

/** 为容器补全双轴策略并展开 padding；不修改作者 Source */
export const resolveLayoutContainerBox = (source: IRLayoutContainerBox): CanonicalLayoutContainerBox => ({
  size: {
    x: source.size?.x ?? LayoutContainerBoxSchema.shape.size.parse(undefined).x,
    y: source.size?.y ?? LayoutContainerBoxSchema.shape.size.parse(undefined).y,
  },
  padding: resolveBoxSpacing(source.padding, 0),
  overflow: source.overflow ?? LayoutContainerBoxSchema.shape.overflow.parse(undefined),
});
