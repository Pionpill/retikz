import type { JsonObject } from '@retikz/foundation';

import type { EntityKindDefinition, EntityPredicateDefinition, EntityRoleDefinition } from '../../contract';
import type { GraphDefinitionRegistries } from '../../providers';
import type { IRGraphEntity, IRGraphEntityDefaults } from '../../schemas';
import type { GraphAuthorLayer, GraphMemberAppearanceResolveContext } from '../theme';

/** 已通过 Schema 校验的实体谓词解析结果 */
export type CanonicalEntityPredicate = Readonly<{
  /** 对应的实体谓词定义 */
  definition: EntityPredicateDefinition;
  /** 经 `definition.paramsSchema` 校验后的谓词参数 */
  params: JsonObject;
}>;

/** 解析实体语义所需的最小注册表上下文 */
export type EntityResolveContext = Pick<GraphDefinitionRegistries, 'entityRoles' | 'entityKinds' | 'entityPredicates'>;

/** 解析完成后的规范实体模型 */
export type CanonicalEntity = Readonly<{
  /** 原始实体 IR 输入 */
  source: IRGraphEntity;
  /** 解析命中的实体角色定义 */
  roleDefinition: EntityRoleDefinition;
  /** 解析命中的实体子类型定义 */
  kindDefinition?: EntityKindDefinition;
  /** 解析并校验完成的实体谓词信息 */
  predicate?: CanonicalEntityPredicate;
}>;

/** 解析实体有效外观所需的主题与注册表上下文 */
export type EntityAppearanceResolveContext = GraphMemberAppearanceResolveContext;

/** 将祖先 Graph 作用域配置投影到实体时所需的上下文 */
export type EntityGraphLayerResolveContext = EntityResolveContext &
  Readonly<{
    /** 按由外向内继承顺序排列的祖先配置层 */
    layers: ReadonlyArray<GraphAuthorLayer>;
  }>;

/** 经主题、规则与显式覆盖合并后的实体有效外观 */
export type MergedEntityAppearance = Readonly<IRGraphEntityDefaults>;
