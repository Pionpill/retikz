import type { AnyCompositeDefinition } from '../contract';
import { RetikzCoreError, RetikzCoreErrorCode } from '../error';

/**
 * 构建复合组件（composite）定义注册表
 * @description 返回按 `namespace` 与 `type` 两级索引的只读 Map（`registry.get(namespace)?.get(type)`）。两个字段独立匹配且允许包含点号，Core 不维护命名空间白名单
 * @param composites 可选的复合组件定义列表
 * @returns 按 `namespace` -> `type` 两级索引的只读注册表
 * @throws 同一 `namespace` 下存在重复 `type` 时抛出 `RetikzCoreError`
 */
export const resolveCompositeRegistry = (
  composites?: ReadonlyArray<AnyCompositeDefinition>,
): ReadonlyMap<string, ReadonlyMap<string, AnyCompositeDefinition>> => {
  const registry = new Map<string, Map<string, AnyCompositeDefinition>>();

  for (const definition of composites ?? []) {
    const definitionsByType = registry.get(definition.namespace);
    if (definitionsByType === undefined) {
      registry.set(definition.namespace, new Map([[definition.type, definition]]));
      continue;
    }

    if (definitionsByType.has(definition.type)) {
      throw new RetikzCoreError(
        RetikzCoreErrorCode.Provider,
        `duplicate composite registration: "${definition.namespace}.${definition.type}"`,
      );
    }

    definitionsByType.set(definition.type, definition);
  }

  return registry;
};
