import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../errors';
import type { FlowThemeDefinition } from '../contract';

/**
 * 校验自定义 Flow 主题定义并构建按名称索引的注册表；相同对象引用自动去重
 *
 * @param custom 自定义 Flow 主题定义列表
 * @returns 按主题名称索引的只读映射
 * @throws {RetikzDiagramError} 同名收到不同主题定义对象时抛出 `DIAGRAM_PROVIDER_DEFINITION_DUPLICATE`
 */
export const resolveFlowThemeRegistry = (
  custom: ReadonlyArray<FlowThemeDefinition> | undefined = undefined,
): ReadonlyMap<string, FlowThemeDefinition> => {
  const registry = new Map<string, FlowThemeDefinition>();

  for (const definition of custom ?? []) {
    const existing = registry.get(definition.name);
    if (existing === definition) continue;
    if (existing !== undefined) {
      throw new RetikzDiagramError({
        code: RetikzDiagramErrorCode.ProviderDefinitionDuplicate,
        message: `Flow theme '${definition.name}' is already registered.`,
        details: {
          capability: 'flow-theme',
          key: definition.name,
          availableKeys: [...registry.keys()],
        },
      });
    }

    registry.set(definition.name, definition);
  }

  return registry;
};
