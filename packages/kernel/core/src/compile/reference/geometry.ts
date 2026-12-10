import type { Transform } from '../../contract';
import type { IRPosition } from '../../schemas';
import { applyScopeTransform, applyTransformChain, inverseTransformChain } from '../_shared';
import type { ComposedScopeTransform } from '../_shared';
import { projectLayoutWithTransform, projectPublishedCompileLayout } from '../boundary';
import type { CompiledReferenceGeometry } from './types';

/** 从实际位置或布局读取中心，不为坐标构造虚拟节点 */
export const referencePositionOf = (geometry: CompiledReferenceGeometry): IRPosition =>
  'position' in geometry ? geometry.position : [geometry.geometry.rect.x, geometry.geometry.rect.y];

/** 将引用几何投影到父空间 */
export const projectReferenceGeometry = (
  geometry: CompiledReferenceGeometry,
  transform: ComposedScopeTransform,
): CompiledReferenceGeometry =>
  'position' in geometry
    ? { position: applyScopeTransform(geometry.position, transform) }
    : projectLayoutWithTransform(geometry, transform);

/** 将已发布的世界空间引用经过当前 Scope 自身变换重新投影 */
export const projectPublishedReference = (
  geometry: CompiledReferenceGeometry,
  parentChain: ReadonlyArray<Transform>,
  ownChain: ReadonlyArray<Transform>,
): CompiledReferenceGeometry => {
  if (ownChain.length === 0) return geometry;
  if (!('position' in geometry)) return projectPublishedCompileLayout(geometry, parentChain, ownChain);
  const local = inverseTransformChain(geometry.position, parentChain);
  return { position: applyTransformChain(applyTransformChain(local, ownChain), parentChain) };
};
