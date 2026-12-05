import type { IRAbsoluteTarget, IRCoordinate, IRPolarPosition } from '../../schemas';
import type {
  CanonicalAbsoluteTarget,
  CanonicalPolarPosition,
  CanonicalPosition,
  PositionResolveContext,
} from './types';

/** 补齐嵌套极坐标原点，不执行引用查询 */
export const resolvePolarPosition = (position: IRPolarPosition): CanonicalPolarPosition => {
  const { origin = [0, 0], angle, radius } = position;
  return {
    origin: typeof origin === 'string' || Array.isArray(origin) ? origin : resolvePolarPosition(origin),
    angle,
    radius,
  };
};

/** 补齐绝对目标中的嵌套位置表达式 */
export const resolveAbsoluteTarget = (target: IRAbsoluteTarget): CanonicalAbsoluteTarget => {
  if (Array.isArray(target) || 'id' in target) return target;
  if ('between' in target) {
    return {
      between: [resolveAbsoluteTarget(target.between[0]), resolveAbsoluteTarget(target.between[1])],
      fraction: target.fraction,
    };
  }
  if ('offset' in target) {
    return {
      of: typeof target.of === 'string' || Array.isArray(target.of) ? target.of : resolvePolarPosition(target.of),
      offset: target.offset,
    };
  }
  return resolvePolarPosition(target);
};

/** 将稀疏坐标声明确定为完整位置表达式，几何引用留给编译阶段 */
export const resolvePosition = (
  position: IRCoordinate['position'],
  context: PositionResolveContext,
): CanonicalPosition => {
  if (!Array.isArray(position) && 'direction' in position) {
    return { ...position, distance: position.distance ?? context.nodeDistance };
  }
  return resolveAbsoluteTarget(position) as CanonicalPosition;
};
