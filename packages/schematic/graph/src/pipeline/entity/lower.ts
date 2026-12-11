import type { IRBoxSize, IRNode } from '@retikz/core';

import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';
import type { CanonicalEntity, MergedEntityAppearance } from '../../resolve';
import type { IRGraphEntity } from '../../schemas';

type NodeMinimumSize = number | IRBoxSize;

const sizeAxis = (size: NodeMinimumSize | undefined, axis: 'width' | 'height'): number | undefined =>
  typeof size === 'number' ? size : (size?.[axis] ?? size?.default);

const mergeMinimumSize = (
  roleMinimumSize: NodeMinimumSize | undefined,
  sourceMinimumSize: NodeMinimumSize | undefined,
): NodeMinimumSize | undefined => {
  const roleWidth = sizeAxis(roleMinimumSize, 'width');
  const roleHeight = sizeAxis(roleMinimumSize, 'height');
  const sourceWidth = sizeAxis(sourceMinimumSize, 'width');
  const sourceHeight = sizeAxis(sourceMinimumSize, 'height');
  const width =
    roleWidth === undefined && sourceWidth === undefined ? undefined : Math.max(roleWidth ?? 0, sourceWidth ?? 0);
  const height =
    roleHeight === undefined && sourceHeight === undefined ? undefined : Math.max(roleHeight ?? 0, sourceHeight ?? 0);
  if (width === undefined && height === undefined) return undefined;

  return {
    ...(width === undefined ? {} : { width }),
    ...(height === undefined ? {} : { height }),
  };
};

const ENTITY_SEMANTIC_FIELDS = new Set<keyof IRGraphEntity>([
  'namespace',
  'type',
  'role',
  'kind',
  'group',
  'predicate',
  'status',
]);

const isDefinedNodeField = ([key, value]: [string, unknown]): boolean =>
  !ENTITY_SEMANTIC_FIELDS.has(key as keyof IRGraphEntity) && value !== undefined;

/** 剔除实体专属语义字段，提取已显式声明的 Core Node 字段 */
const definedNodeFields = (source: IRGraphEntity): Partial<IRNode> =>
  Object.fromEntries(Object.entries(source).filter(isDefinedNodeField));

/**
 * 将规范实体、角色几何结构与解析后的外观合并下沉为单个 Core Node
 *
 * @param entity 已解析的规范实体（调用前须具备 `source.position`）
 * @param appearance 合并主题与规则后的实体有效样式和布局
 * @returns 对应的 Core Node IR
 * @throws {RetikzGraphError} 缺少 `position` 时抛出 `GRAPH_COMPILE_INVARIANT`
 */
export const lowerEntity = (entity: CanonicalEntity, appearance: MergedEntityAppearance): IRNode => {
  const source = entity.source;
  if (source.position === undefined) {
    const label = source.id === undefined ? 'Entity' : `Entity '${source.id}'`;
    throw new RetikzGraphError({
      code: RetikzGraphErrorCode.CompileInvariant,
      message: `${label} requires position before lowering.`,
      details: {
        capability: 'entity-position',
        ...(source.id === undefined ? {} : { key: source.id, nodeId: source.id }),
      },
    });
  }

  const minimumSize = mergeMinimumSize(entity.roleDefinition.minimumSize, appearance.layout?.minimumSize);

  return {
    type: 'node',
    ...definedNodeFields(source),
    position: source.position,
    shape: entity.roleDefinition.shape,
    ...(entity.roleDefinition.boundary === undefined ? {} : { boundary: entity.roleDefinition.boundary }),
    ...(entity.roleDefinition.cornerRadius === undefined ? {} : { cornerRadius: entity.roleDefinition.cornerRadius }),
    style: {
      ...appearance.style,
    },
    layout: {
      ...appearance.layout,
      padding: entity.roleDefinition.padding,
      ...(minimumSize === undefined ? {} : { minimumSize }),
    },
  };
};
