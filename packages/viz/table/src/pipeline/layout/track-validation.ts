import { RetikzTableError } from '../../error';
import { TableTrackSizeKind } from '../../schemas';
import type { CanonicalTableTrackSize } from './types';

const assertFiniteNonnegative = (value: number, name: string): void => {
  if (!Number.isFinite(value) || value < 0) {
    throw new RetikzTableError(`table: ${name} must be a finite nonnegative number`);
  }
};

const assertFinitePositive = (value: number, name: string): void => {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RetikzTableError(`table: ${name} must be a finite positive number`);
  }
};

/**
 * 校验单条规范轨道的静态值域与嵌套上下界约束
 *
 * @param track 已展开默认值的规范轨道尺寸
 * @param index 轨道在轴上的规范下标，用于构造错误消息
 * @throws {RetikzTableError} 当固定尺寸非负性、弹性权重正数约束或固定上下界顺序被违反时抛出
 */
export const assertTableTrackSize = (track: CanonicalTableTrackSize, index: number): void => {
  switch (track.kind) {
    case TableTrackSizeKind.Fixed:
      assertFiniteNonnegative(track.value, `track ${index} fixed value`);
      return;
    case TableTrackSizeKind.Auto:
      return;
    case TableTrackSizeKind.Fraction:
      assertFinitePositive(track.weight, `track ${index} fraction weight`);
      return;
    case TableTrackSizeKind.Minmax:
      switch (track.min.kind) {
        case TableTrackSizeKind.Fixed:
          assertFiniteNonnegative(track.min.value, `track ${index} min fixed value`);
          break;
        case TableTrackSizeKind.Auto:
          break;
        default:
          throw new RetikzTableError(`table: track ${index} has an invalid min kind`);
      }

      switch (track.max.kind) {
        case TableTrackSizeKind.Fixed:
          assertFiniteNonnegative(track.max.value, `track ${index} max fixed value`);
          if (track.min.kind === TableTrackSizeKind.Fixed && track.min.value > track.max.value) {
            throw new RetikzTableError(`table: track ${index} fixed max must be greater than or equal to fixed min`);
          }
          break;
        case TableTrackSizeKind.Fraction:
          assertFinitePositive(track.max.weight, `track ${index} max fraction weight`);
          break;
        case TableTrackSizeKind.Auto:
          break;
        default:
          throw new RetikzTableError(`table: track ${index} has an invalid max kind`);
      }

      return;
    default:
      return track satisfies never;
  }
};
