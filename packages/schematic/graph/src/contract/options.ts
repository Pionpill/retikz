import type { EntityKindDefinition, EntityPredicateDefinition, EntityRoleDefinition } from './entity';
import type { RelationKindDefinition, RelationPredicateDefinition, RelationRoleDefinition } from './relation';
import type { GraphThemeDefinition } from './theme';

/** 向 Graph 编译上下文注册的自定义扩展定义 */
export type GraphDefinitionOptions = Readonly<{
  /**
   * 自定义实体角色定义
   * @default []
   */
  entityRoles?: ReadonlyArray<EntityRoleDefinition>;
  /**
   * 自定义实体子类型定义
   * @default []
   */
  entityKinds?: ReadonlyArray<EntityKindDefinition>;
  /**
   * 自定义实体谓词定义
   * @default []
   */
  entityPredicates?: ReadonlyArray<EntityPredicateDefinition>;
  /**
   * 自定义关系角色定义
   * @default []
   */
  relationRoles?: ReadonlyArray<RelationRoleDefinition>;
  /**
   * 自定义关系子类型定义
   * @default []
   */
  relationKinds?: ReadonlyArray<RelationKindDefinition>;
  /**
   * 自定义关系谓词定义
   * @default []
   */
  relationPredicates?: ReadonlyArray<RelationPredicateDefinition>;
  /**
   * 按名称与 Core Theme 关联的 Graph 主题定义
   * @default []
   */
  graphThemeDefinitions?: ReadonlyArray<GraphThemeDefinition>;
}>;
