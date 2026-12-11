import type { TableThemeDefinition } from '../../contract';
import { RetikzTableError } from '../../error';

/**
 * 构建表格主题样式定义注册表并拒绝同名冲突
 *
 * @param custom 可选的自定义表格主题定义列表
 * @returns 按主题名称索引的只读注册表
 * @throws {RetikzTableError} 当存在同名表格主题定义时抛出
 */
export const resolveTableThemeRegistry = (
  custom: ReadonlyArray<TableThemeDefinition> | undefined = undefined,
): ReadonlyMap<string, TableThemeDefinition> => {
  const registry = new Map<string, TableThemeDefinition>();

  for (const definition of custom ?? []) {
    if (registry.has(definition.name)) {
      throw new RetikzTableError(`Table theme '${definition.name}' is already registered.`);
    }

    registry.set(definition.name, definition);
  }

  return registry;
};
