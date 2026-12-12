import type { JsonObject } from '@retikz/foundation';

import type { RelationKindDefinition, RelationPredicateDefinition, RelationRoleDefinition } from '../../contract';
import type { GraphDefinitionRegistries } from '../../providers';
import type { IRGraphRelation, IRGraphRelationDefaults, RelationDirection } from '../../schemas';
import type { IRGraphRelationRoleTokenRecipe } from '../../schemas';
import type { GraphAuthorLayer, GraphMemberAppearanceResolveContext } from '../theme';

/** 已通过 Schema 校验的关系谓词解析结果 */
export type CanonicalRelationPredicate = Readonly<{
  /** 对应的关系谓词定义 */
  definition: RelationPredicateDefinition;
  /** 经 `definition.paramsSchema` 校验后的谓词参数 */
  params: JsonObject;
}>;

/** 解析关系语义所需的最小注册表上下文 */
export type RelationResolveContext = Pick<
  GraphDefinitionRegistries,
  'relationRoles' | 'relationKinds' | 'relationPredicates'
>;

/** 解析完成后的规范关系模型 */
export type CanonicalRelation = Readonly<{
  /** 原始关系 IR 输入 */
  source: IRGraphRelation;
  /** 解析命中的关系角色定义 */
  roleDefinition: RelationRoleDefinition;
  /** 解析命中的关系子类型定义 */
  kindDefinition?: RelationKindDefinition;
  /** 解析并校验完成的关系谓词信息 */
  predicate?: CanonicalRelationPredicate;
  /** 结合显式指定、子类型默认与角色默认后确定的有效语义方向 */
  effectiveDirection: RelationDirection;
}>;

/** 解析关系有效外观所需的主题与注册表上下文 */
export type RelationAppearanceResolveContext = GraphMemberAppearanceResolveContext;

/** 解析关系有效结构所需的主题与注册表上下文 */
export type RelationStructureResolveContext = GraphMemberAppearanceResolveContext;

/** 将祖先 Graph 作用域配置投影到关系时所需的上下文 */
export type RelationGraphLayerResolveContext = RelationResolveContext &
  Readonly<{
    /** 按由外向内继承顺序排列的祖先配置层 */
    layers: ReadonlyArray<GraphAuthorLayer>;
  }>;

/** 经角色、子类型、谓词与主题规则合并后的完整关系结构（端点标记与虚线配置） */
export type MergedRelationStructure = IRGraphRelationRoleTokenRecipe;

/** 经主题、规则与显式覆盖合并后的关系有效外观 */
export type MergedRelationAppearance = Readonly<IRGraphRelationDefaults>;
