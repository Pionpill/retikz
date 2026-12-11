import type {
  EntityPredicateDefinition,
  EntityRoleDefinition,
  GraphDefinitionOptions,
  GraphThemeDefinition,
  RelationKindDefinition,
  RelationPredicateDefinition,
  RelationRoleDefinition,
} from '../../contract';
import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';
import type { EntityKindRegistry } from '../entity';
import { resolveEntityKindRegistry, resolveEntityPredicateRegistry, resolveEntityRoleRegistry } from '../entity';
import {
  resolveRelationKindRegistry,
  resolveRelationPredicateRegistry,
  resolveRelationRoleRegistry,
} from '../relation';
import { resolveGraphThemeRegistry } from '../theme';

/** 按注册键合并多组定义，相同对象引用自动去重，不同引用视为冲突 */
const mergeDefinitionCollection = <TDefinition>(
  collections: ReadonlyArray<ReadonlyArray<TDefinition> | undefined>,
  options: {
    /** 当前合并的扩展能力字段名 */
    capability: keyof GraphDefinitionOptions;
    /** 报错信息中使用的能力显示名 */
    label: string;
    /** 提取定义稳定注册键的回调 */
    keyOf: (definition: TDefinition) => string;
  },
): ReadonlyArray<TDefinition> => {
  const definitions = new Map<string, TDefinition>();
  const { capability, label, keyOf } = options;

  for (const collection of collections) {
    for (const definition of collection ?? []) {
      const key = keyOf(definition);
      const existing = definitions.get(key);
      if (existing === undefined) {
        definitions.set(key, definition);
        continue;
      }

      if (!Object.is(existing, definition)) {
        throw new RetikzGraphError({
          code: RetikzGraphErrorCode.ProviderDefinitionConflict,
          message: `${label} '${key}' received a different definition object in one provider assembly.`,
          details: { capability, key },
        });
      }
    }
  }

  return Object.freeze([...definitions.values()]);
};

/** 单次 Graph 编译装配共享的全部已解析注册表 */
export type GraphDefinitionRegistries = Readonly<{
  /** 按角色标识索引的实体角色注册表 */
  entityRoles: ReadonlyMap<string, EntityRoleDefinition>;
  /** 按角色与子类型二级索引的实体子类型注册表 */
  entityKinds: EntityKindRegistry;
  /** 按名称索引的实体谓词注册表 */
  entityPredicates: ReadonlyMap<string, EntityPredicateDefinition>;
  /** 按角色标识索引的关系角色注册表 */
  relationRoles: ReadonlyMap<string, RelationRoleDefinition>;
  /** 按子类型标识索引的关系子类型注册表 */
  relationKinds: ReadonlyMap<string, RelationKindDefinition>;
  /** 按名称索引的关系谓词注册表 */
  relationPredicates: ReadonlyMap<string, RelationPredicateDefinition>;
  /** 按名称索引的 Graph 主题定义注册表 */
  graphThemeDefinitions: ReadonlyMap<string, GraphThemeDefinition>;
}>;

/**
 * 合并多处来源贡献的 Graph 扩展定义，并按对象引用去重
 *
 * @param optionSets 来自各层作用域或宿主的扩展定义集合
 * @returns 合并去重后的扩展定义配置
 * @throws {RetikzGraphError} 同一注册键收到两个不同定义对象时抛出 `GRAPH_PROVIDER_DEFINITION_CONFLICT`
 */
export const mergeGraphDefinitionOptions = (
  optionSets: ReadonlyArray<GraphDefinitionOptions>,
): GraphDefinitionOptions => ({
  entityRoles: mergeDefinitionCollection(
    optionSets.map(options => options.entityRoles),
    {
      capability: 'entityRoles',
      label: 'Entity role',
      keyOf: definition => definition.role,
    },
  ),
  entityKinds: mergeDefinitionCollection(
    optionSets.map(options => options.entityKinds),
    {
      capability: 'entityKinds',
      label: 'Entity kind',
      keyOf: definition => JSON.stringify([definition.role, definition.kind]),
    },
  ),
  entityPredicates: mergeDefinitionCollection(
    optionSets.map(options => options.entityPredicates),
    {
      capability: 'entityPredicates',
      label: 'Entity predicate',
      keyOf: definition => definition.name,
    },
  ),
  relationRoles: mergeDefinitionCollection(
    optionSets.map(options => options.relationRoles),
    {
      capability: 'relationRoles',
      label: 'Relation role',
      keyOf: definition => definition.role,
    },
  ),
  relationKinds: mergeDefinitionCollection(
    optionSets.map(options => options.relationKinds),
    {
      capability: 'relationKinds',
      label: 'Relation kind',
      keyOf: definition => definition.kind,
    },
  ),
  relationPredicates: mergeDefinitionCollection(
    optionSets.map(options => options.relationPredicates),
    {
      capability: 'relationPredicates',
      label: 'Relation predicate',
      keyOf: definition => definition.name,
    },
  ),
  graphThemeDefinitions: mergeDefinitionCollection(
    optionSets.map(options => options.graphThemeDefinitions),
    {
      capability: 'graphThemeDefinitions',
      label: 'Graph theme',
      keyOf: definition => definition.name,
    },
  ),
});

/**
 * 一次性校验并构建全部 Graph 扩展定义注册表
 *
 * @param options 待注册的自定义实体、关系与主题定义，默认为空对象
 * @returns 已校验并可供解析与下沉阶段共享的注册表集合
 * @throws {RetikzGraphError} 存在重复注册、缺失引用或冲突方向定义时抛出对应错误码
 */
export const resolveGraphDefinitionOptions = (options: GraphDefinitionOptions = {}): GraphDefinitionRegistries => {
  const entityRoles = resolveEntityRoleRegistry(options.entityRoles);
  const entityKinds = resolveEntityKindRegistry(options.entityKinds, entityRoles);
  const entityPredicates = resolveEntityPredicateRegistry(options.entityPredicates, entityRoles, entityKinds);
  const relationRoles = resolveRelationRoleRegistry(options.relationRoles);
  const relationKinds = resolveRelationKindRegistry(options.relationKinds, relationRoles);
  const relationPredicates = resolveRelationPredicateRegistry(options.relationPredicates, relationRoles, relationKinds);

  return {
    entityRoles,
    entityKinds,
    entityPredicates,
    relationRoles,
    relationKinds,
    relationPredicates,
    graphThemeDefinitions: resolveGraphThemeRegistry(options.graphThemeDefinitions),
  };
};
