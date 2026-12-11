import { resolveBoxSpacing } from '@retikz/core';

import { SurfaceSchema } from '../schema';
import type { IRSurface } from '../schema';
import type { CanonicalSurface } from './types';

/**
 * 补齐承托面板的默认盒模型属性，并将内边距简写展开为四边数值对象
 *
 * @param source 原始承托面板 IR 配置
 * @returns 已展开四边内边距并确定溢出行为与圆角半径的规范化配置
 */
export const resolveSurface = (source: IRSurface): CanonicalSurface => ({
  ...source,
  padding: resolveBoxSpacing(source.padding, 0),
  overflow: source.overflow ?? SurfaceSchema.shape.overflow.parse(undefined),
  cornerRadius: source.cornerRadius ?? SurfaceSchema.shape.cornerRadius.parse(undefined),
});
