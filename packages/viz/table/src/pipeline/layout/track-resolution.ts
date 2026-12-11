import { RetikzTableError } from '../../error';
import type { IRTableTrackOverride, IRTableTrackSize } from '../../schemas';
import { TableTrackSizeKind } from '../../schemas';
import type { CanonicalTableTrackSize } from './types';

/**
 * 补全单个轨道尺寸的运行时默认值并递归冻结
 *
 * @param size 表格轨道尺寸 IR
 * @returns 已补全默认弹性权重并冻结的规范轨道尺寸
 */
export const expandTableTrackSize = (size: IRTableTrackSize): CanonicalTableTrackSize => {
  const parsed = size;

  switch (parsed.kind) {
    case TableTrackSizeKind.Fixed:
      return Object.freeze({ kind: parsed.kind, value: parsed.value });
    case TableTrackSizeKind.Auto:
      return Object.freeze({ kind: parsed.kind });
    case TableTrackSizeKind.Fraction:
      return Object.freeze({ kind: parsed.kind, weight: parsed.weight ?? 1 });
    case TableTrackSizeKind.Minmax:
      return Object.freeze({
        kind: parsed.kind,
        min: expandTableTrackSize(parsed.min) as CanonicalTableTrackSize & ({ kind: 'fixed' } | { kind: 'auto' }),
        max: expandTableTrackSize(parsed.max) as CanonicalTableTrackSize &
          ({ kind: 'fixed' } | { kind: 'auto' } | { kind: 'fraction' }),
      });
  }
};

/**
 * 在轨道数量确定后按规范下标应用稀疏轨道尺寸覆盖
 *
 * @param defaults 与规范轨道同序的默认轨道尺寸
 * @param overrides 稀疏轨道尺寸覆盖列表
 * @returns 应用覆盖后已冻结的规范轨道尺寸数组
 * @throws {RetikzTableError} 当覆盖下标超出轨道总数时抛出
 */
export const applyTableTrackOverrides = (
  defaults: ReadonlyArray<CanonicalTableTrackSize>,
  overrides: ReadonlyArray<IRTableTrackOverride>,
): ReadonlyArray<CanonicalTableTrackSize> => {
  const overrideByIndex = new Map<number, CanonicalTableTrackSize>();
  for (const override of overrides) {
    if (override.index >= defaults.length) {
      throw new RetikzTableError(
        `table: track override index ${override.index} is out of range for ${defaults.length} tracks`,
      );
    }
    overrideByIndex.set(override.index, expandTableTrackSize(override.size));
  }
  return Object.freeze(defaults.map((size, index) => overrideByIndex.get(index) ?? size));
};
