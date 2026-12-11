import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../../errors';
import type { DiagramThemeDefinition } from '../../contract';

/**
 * 校验自定义 Diagram 主题定义并构建按名称索引的注册表
 *
 * @param custom 自定义 Diagram 主题定义列表
 * @returns 按主题名称索引的只读映射
 * @throws {RetikzDiagramError} 出现同名主题定义时抛出 `DIAGRAM_PROVIDER_DEFINITION_DUPLICATE`
 */
export const resolveDiagramThemeRegistry = (
  custom: ReadonlyArray<DiagramThemeDefinition> | undefined = undefined,
): ReadonlyMap<string, DiagramThemeDefinition> => {
  const registry = new Map<string, DiagramThemeDefinition>();

  for (const definition of custom ?? []) {
    if (registry.has(definition.name)) {
      throw new RetikzDiagramError({
        code: RetikzDiagramErrorCode.ProviderDefinitionDuplicate,
        message: `Diagram theme '${definition.name}' is already registered.`,
        details: {
          capability: 'diagram-theme',
          key: definition.name,
          availableKeys: [...registry.keys()],
        },
      });
    }

    registry.set(definition.name, definition);
  }

  return registry;
};
