import { RetikzCoreError, RetikzCoreErrorCode } from '../../error';
import type { CssColorValue } from './types';

/**
 * 按非负整数索引从分类调色板循环取色
 * @template TColor 调色板中的颜色值类型，返回值保持相同类型
 * @param palette 非空分类调色板
 * @param index 非负安全整数索引，超出长度时取模循环
 * @returns 对应位置的颜色值
 * @throws `palette` 为空或 `index` 不是非负安全整数时抛出 `RetikzCoreError`
 */
export const categoricalColorAt = <TColor extends CssColorValue>(
  palette: ReadonlyArray<TColor>,
  index: number,
): TColor => {
  if (palette.length === 0)
    throw new RetikzCoreError(RetikzCoreErrorCode.Color, 'categoricalColorAt: palette must not be empty.');
  if (!Number.isSafeInteger(index) || index < 0) {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.Color,
      'categoricalColorAt: index must be a non-negative safe integer.',
    );
  }

  return palette[index % palette.length];
};
