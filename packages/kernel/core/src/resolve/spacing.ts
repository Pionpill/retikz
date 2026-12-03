import type { BoundsInsets } from '@retikz/math';

import { RetikzCoreError, RetikzCoreErrorCode } from '../error';
import type { IRBoxSpacing } from '../schemas';

/** 构造上下左右间距相同的结果 */
const buildUniformBoxInsets = (value: number): BoundsInsets => ({
  top: value,
  right: value,
  bottom: value,
  left: value,
});

/**
 * 将数值或分方向的间距配置展开为上下左右四边值
 * @description 单个数值会同时应用到四边；对象中每边依次取单边字段、轴向字段 `x`/`y`、`default` 与 `fallback` 中首个已提供的值
 * @param value 统一数值或分方向间距配置；省略时四边均取 `fallback`
 * @param fallback 配置未提供相应值时使用的兜底间距，必须为有限非负数
 * @returns 包含 `top`、`right`、`bottom`、`left` 的四边间距对象
 * @throws `fallback` 不是有限非负数时抛出 `RetikzCoreError`
 */
export const resolveBoxSpacing = (value: number | IRBoxSpacing | undefined, fallback: number): BoundsInsets => {
  if (!Number.isFinite(fallback) || fallback < 0) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.Contract,
      'resolveBoxSpacing: fallback must be a finite non-negative number',
    );
  }

  if (typeof value === 'number') {
    return buildUniformBoxInsets(value);
  }

  const base = value?.default ?? fallback;

  return {
    top: value?.top ?? value?.y ?? base,
    right: value?.right ?? value?.x ?? base,
    bottom: value?.bottom ?? value?.y ?? base,
    left: value?.left ?? value?.x ?? base,
  };
};
