import type { PropertyPath } from '@retikz/foundation';

import type { Transform } from '../../../contract';
import type {
  IRNodeTarget,
  IRPosition,
  IRRelativeAccumulateTarget,
  IRRelativeTarget,
  IRTarget,
} from '../../../schemas';
import type { ComposedScopeTransform } from '../../_shared';
import { applyScopeTransform, composeScopeTransform, inverseScopeTransform } from '../../_shared';
import type { BoundaryStore } from '../../boundary';
import { evaluateBoundaryPoint, clipBoundaryPolyline, createBoundaryStore } from '../../boundary';
import type { PositionTargetEvaluateContext } from '../../reference';
import { evaluatePositionTarget } from '../../reference';
import { serializeResourceContent } from '../../resource';
import type { PathTargetView, TargetResolution } from '../types';

/** 判断 target 是否为按 id 引用节点或坐标的对象目标 */
const isNodeTarget = (t: IRTarget): t is IRNodeTarget => !Array.isArray(t) && 'id' in t;

/** 判断 target 是否需要由节点边界自动裁剪决定端点 */
export const isAutoBoundaryTarget = (target: IRTarget): boolean =>
  isNodeTarget(target) && target.anchor === undefined && target.offset === undefined;

/** 判断 target 是否为进入 emit 前应被 path 游标归一化的相对端点 */
const isRelative = (t: IRTarget): t is IRRelativeTarget | IRRelativeAccumulateTarget =>
  !Array.isArray(t) && ('relative' in t || 'relativeAccumulate' in t);

/** 在世界坐标系叠加节点目标的 offset */
const addOffset = (base: IRPosition, offset: IRPosition | undefined): IRPosition =>
  offset ? [base[0] + offset[0], base[1] + offset[1]] : base;

/** 在编译阶段绑定路径目标，保留布局引用与来源 */
export const bindPathTarget = (target: IRTarget, context: PositionTargetEvaluateContext): TargetResolution | null => {
  if (isRelative(target)) return null;

  const resolution = evaluatePositionTarget(target, context);

  return {
    target,
    point: resolution.point,
    referencePoint: resolution.referencePoint,
    ...(resolution.reference === undefined || 'position' in resolution.reference.geometry
      ? {}
      : { geometry: resolution.reference.geometry, irPath: resolution.reference.irPath }),
    ...(resolution.canonicalBoundary === undefined ? {} : { canonicalBoundary: resolution.canonicalBoundary }),
  };
};

/** 稳定序列化目标，使绑定与几何消费共享同一查找键 */
export const targetKeyOf = (target: IRTarget): string => {
  // ⚡有限坐标直接组成等价 JSON 键，省去递归副本和通用序列化
  if (Array.isArray(target))
    return Number.isFinite(target[0]) && Number.isFinite(target[1])
      ? `[${target[0]},${target[1]}]`
      : JSON.stringify(target);
  return serializeResourceContent(target);
};

/** 从目标绑定结果构造只读查询视图，不再访问命名空间或定义注册表 */
export const pathTargetViewOf = (
  targets: ReadonlyMap<string, TargetResolution>,
  warn?: (code: string, message: string, reference?: { irPath?: PropertyPath }) => void,
  boundaryStore: BoundaryStore = createBoundaryStore(),
  resolveTransform: (chain: ReadonlyArray<Transform>) => ComposedScopeTransform = composeScopeTransform,
): PathTargetView => {
  const byTarget = new Map<string, TargetResolution>();

  for (const binding of targets.values()) byTarget.set(targetKeyOf(binding.target), binding);

  const bindingOf = (target: IRTarget): TargetResolution | undefined =>
    byTarget.size === 0 ? undefined : byTarget.get(targetKeyOf(target));

  const boundaryStateOf = (binding: TargetResolution, shape: NonNullable<TargetResolution['geometry']>['shape']) => {
    const state = boundaryStore.getOrCreateState(shape);
    return binding.irPath === undefined ? state : { ...state, irPath: binding.irPath };
  };

  const pointOf = (target: IRTarget): IRPosition | null => {
    if (isRelative(target)) return null;

    const binding = bindingOf(target);
    if (binding !== undefined) return binding.point;

    return Array.isArray(target) ? target : null;
  };

  return {
    pointOfTarget: target => pointOf(target),
    referenceOfTarget: target => bindingOf(target)?.referencePoint ?? pointOf(target),
    clipPolylineTarget: (target, points, scopeChain) => {
      const binding = bindingOf(target);
      if (binding?.geometry === undefined || !isNodeTarget(target) || !isAutoBoundaryTarget(target)) return [...points];

      const node = binding.geometry;
      const transform = scopeChain.length === 0 ? undefined : resolveTransform(scopeChain);
      const clipped = clipBoundaryPolyline(
        node,
        transform === undefined ? points : points.map(position => applyScopeTransform(position, transform)),
        {
          boundary: target.boundary,
          canon: binding.canonicalBoundary,
          warn: warn === undefined ? undefined : (code, message) => warn(code, message, binding),
          state: boundaryStateOf(binding, node.shape),
        },
      );
      return transform === undefined ? clipped : clipped.map(position => inverseScopeTransform(position, transform));
    },
    clipTarget: (target, toward, scopeChain) => {
      const binding = bindingOf(target);
      // ⚡复用本次查到的绑定，普通坐标不再重复生成查询键
      if (binding?.geometry === undefined || !isNodeTarget(target))
        return isRelative(target)
          ? null
          : binding !== undefined
            ? binding.point
            : Array.isArray(target)
              ? target
              : null;

      const node = binding.geometry;
      const boundary = target.boundary;
      const transform = scopeChain.length === 0 ? undefined : resolveTransform(scopeChain);
      const towardGlobal = transform === undefined ? toward : applyScopeTransform(toward, transform);
      const state = boundaryStateOf(binding, node.shape);
      const base =
        target.anchor === undefined
          ? evaluateBoundaryPoint(node, towardGlobal, {
              boundary,
              canon: binding.canonicalBoundary,
              warn: warn === undefined ? undefined : (code, message) => warn(code, message, binding),
              state,
            })
          : boundaryStore.getOrCreateAnchor(node, target.anchor, boundary, binding.canonicalBoundary, state);
      const global = addOffset(base, target.offset);

      return transform === undefined ? global : inverseScopeTransform(global, transform);
    },
  };
};
