import type { CanonicalPathStep } from '../../../../resolve';
import type { IRTarget } from '../../../../schemas';
import type { EvaluablePosition } from '../../../reference';

/** 具有普通目标点、可作为后续 step 前驱的 path step */
export type StrokeTargetStep = Exclude<
  CanonicalPathStep,
  | { kind: 'cycle' }
  | { kind: 'arc' }
  | { kind: 'circlePath' }
  | { kind: 'ellipsePath' }
  | { kind: 'rectangle' }
  | { kind: 'smooth' }
>;

/** 判断 step 是否具有普通 `to` 目标 */
export const isStrokeTargetStep = (canon: CanonicalPathStep): canon is StrokeTargetStep =>
  canon.kind !== 'cycle' &&
  canon.kind !== 'arc' &&
  canon.kind !== 'circlePath' &&
  canon.kind !== 'ellipsePath' &&
  canon.kind !== 'rectangle' &&
  canon.kind !== 'smooth';

type ResolvablePositionOrTarget = IRTarget | EvaluablePosition | string | undefined;

/** 从目标或位置配置中提取一个节点 id，用于引用未找到时的警告 */
export const nodeIdFromResolvableTarget = (target: ResolvablePositionOrTarget): string | undefined => {
  if (target === undefined || Array.isArray(target)) return undefined;
  if (typeof target === 'string') return target;
  if ('id' in target) return target.id;
  if ('between' in target) {
    return nodeIdFromResolvableTarget(target.between[0]) ?? nodeIdFromResolvableTarget(target.between[1]);
  }
  if ('of' in target) return nodeIdFromResolvableTarget(target.of);
  if ('origin' in target) return nodeIdFromResolvableTarget(target.origin);

  return undefined;
};
