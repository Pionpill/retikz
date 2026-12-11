import type { GraphThemeDefinition } from '../../contract';
import { RetikzGraphError, RetikzGraphErrorCode } from '../../errors';

/**
 * 校验自定义 Graph 主题定义并构建按名称索引的注册表
 *
 * @param custom 自定义 Graph 主题定义列表
 * @returns 按主题名称索引的只读映射
 * @throws {RetikzGraphError} 出现同名主题定义时抛出 `GRAPH_PROVIDER_DEFINITION_DUPLICATE`
 */
export const resolveGraphThemeRegistry = (
  custom: ReadonlyArray<GraphThemeDefinition> | undefined = undefined,
): ReadonlyMap<string, GraphThemeDefinition> => {
  const registry = new Map<string, GraphThemeDefinition>();

  for (const definition of custom ?? []) {
    if (registry.has(definition.name)) {
      throw new RetikzGraphError({
        code: RetikzGraphErrorCode.ProviderDefinitionDuplicate,
        message: `Graph theme '${definition.name}' is already registered.`,
        details: { capability: 'graph-theme', key: definition.name },
      });
    }

    registry.set(definition.name, definition);
  }

  return registry;
};
