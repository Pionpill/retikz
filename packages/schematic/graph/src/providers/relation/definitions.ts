import type { RelationRoleDefinition } from '../../contract';
import { defineRelationRole } from '../../contract';
import { RelationDirection } from '../../schemas';
import { BuiltinRelationRole } from '../../shared';

const noMarker = false as const;

const solid = false as const;

/** 内置 `association` 关系角色定义，采用菱形端标表示一般关联，支持无向、正向、反向与双向 */
export const associationRelationRoleDefinition = defineRelationRole({
  role: BuiltinRelationRole.Association,
  description: '两个对象之间的一般关联',
  defaultDirection: RelationDirection.Forward,
  allowedDirections: [
    RelationDirection.None,
    RelationDirection.Forward,
    RelationDirection.Reverse,
    RelationDirection.Both,
  ],
  directions: {
    [RelationDirection.None]: { sourceMarker: noMarker, targetMarker: noMarker, dashPattern: solid },
    [RelationDirection.Forward]: {
      sourceMarker: noMarker,
      targetMarker: { shape: 'diamond' },
      dashPattern: solid,
    },
    [RelationDirection.Reverse]: {
      sourceMarker: { shape: 'diamond' },
      targetMarker: noMarker,
      dashPattern: solid,
    },
    [RelationDirection.Both]: {
      sourceMarker: { shape: 'diamond' },
      targetMarker: { shape: 'diamond' },
      dashPattern: solid,
    },
  },
});

/** 内置 `dependency` 关系角色定义，采用正向直线箭头表示依赖关系 */
export const dependencyRelationRoleDefinition = defineRelationRole({
  role: BuiltinRelationRole.Dependency,
  description: '依赖方指向被依赖方的依赖关系',
  defaultDirection: RelationDirection.Forward,
  allowedDirections: [RelationDirection.Forward],
  directions: {
    [RelationDirection.Forward]: {
      sourceMarker: noMarker,
      targetMarker: { shape: 'straightBarb' },
      dashPattern: solid,
    },
  },
});

/** 内置 `generalization` 关系角色定义，采用正向三角箭头表示泛化或继承关系 */
export const generalizationRelationRoleDefinition = defineRelationRole({
  role: BuiltinRelationRole.Generalization,
  description: '子类型指向父类型的泛化关系',
  defaultDirection: RelationDirection.Forward,
  allowedDirections: [RelationDirection.Forward],
  directions: {
    [RelationDirection.Forward]: {
      sourceMarker: noMarker,
      targetMarker: { shape: 'normal' },
      dashPattern: solid,
    },
  },
});

/** 内置 `flow` 关系角色定义，采用 `stealth` 箭头表示流动关系，支持正向、反向与双向 */
export const flowRelationRoleDefinition = defineRelationRole({
  role: BuiltinRelationRole.Flow,
  description: '对象、活动或状态之间的流动关系',
  defaultDirection: RelationDirection.Forward,
  allowedDirections: [RelationDirection.Forward, RelationDirection.Reverse, RelationDirection.Both],
  directions: {
    [RelationDirection.Forward]: {
      sourceMarker: noMarker,
      targetMarker: { shape: 'stealth' },
      dashPattern: solid,
    },
    [RelationDirection.Reverse]: {
      sourceMarker: { shape: 'stealth' },
      targetMarker: noMarker,
      dashPattern: solid,
    },
    [RelationDirection.Both]: {
      sourceMarker: { shape: 'stealth' },
      targetMarker: { shape: 'stealth' },
      dashPattern: solid,
    },
  },
});

/** 内置 `influence` 关系角色定义，采用圆形端标表示影响关系，支持正向、反向与双向 */
export const influenceRelationRoleDefinition = defineRelationRole({
  role: BuiltinRelationRole.Influence,
  description: '一个对象对另一个对象产生作用的影响关系',
  defaultDirection: RelationDirection.Forward,
  allowedDirections: [RelationDirection.Forward, RelationDirection.Reverse, RelationDirection.Both],
  directions: {
    [RelationDirection.Forward]: {
      sourceMarker: noMarker,
      targetMarker: { shape: 'circle' },
      dashPattern: solid,
    },
    [RelationDirection.Reverse]: {
      sourceMarker: { shape: 'circle' },
      targetMarker: noMarker,
      dashPattern: solid,
    },
    [RelationDirection.Both]: {
      sourceMarker: { shape: 'circle' },
      targetMarker: { shape: 'circle' },
      dashPattern: solid,
    },
  },
});

/** 按固定顺序排列的全部内置关系角色定义 */
export const BUILTIN_RELATION_ROLE_DEFINITIONS: ReadonlyArray<RelationRoleDefinition> = Object.freeze([
  associationRelationRoleDefinition,
  dependencyRelationRoleDefinition,
  generalizationRelationRoleDefinition,
  flowRelationRoleDefinition,
  influenceRelationRoleDefinition,
]);
