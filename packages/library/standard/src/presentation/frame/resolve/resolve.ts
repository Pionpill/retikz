import { resolveBoxSpacing } from '@retikz/core';

import { FrameSchema } from '../schema';
import type { IRFrame } from '../schema';
import type { CanonicalFrame } from './types';

/**
 * 补齐画框的各项默认配置并将 `padding` 展开为四边盒模型间距
 *
 * @param source 持久化的画框复合图元输入
 * @returns 边框样式、内边距、标题间距与排列方向均已确定的规范化画框配置
 */
export const resolveFrame = (source: IRFrame): CanonicalFrame => ({
  ...source,
  localNamespace: source.localNamespace ?? FrameSchema.shape.localNamespace.parse(undefined),
  boundingShape: source.boundingShape ?? FrameSchema.shape.boundingShape.parse(undefined),
  padding: resolveBoxSpacing(source.padding, resolveBoxSpacing(FrameSchema.shape.padding.parse(undefined), 0).top),
  gap: source.gap ?? FrameSchema.shape.gap.parse(undefined),
  headerDirection: source.headerDirection ?? FrameSchema.shape.headerDirection.parse(undefined),
  border: {
    ...source.border,
    style: source.border?.style ?? FrameSchema.shape.border.unwrap().shape.style.parse(undefined),
    cornerRadius: source.border?.cornerRadius ?? FrameSchema.shape.border.unwrap().shape.cornerRadius.parse(undefined),
  },
});
