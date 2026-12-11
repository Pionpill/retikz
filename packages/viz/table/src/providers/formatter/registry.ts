import type { AnyCellFormatterDefinition } from '../../contract';
import { RetikzTableError } from '../../error';
import { BUILTIN_CELL_FORMATTERS } from './definitions';

/**
 * 合并内置与自定义单元格格式化器定义并构建只读注册表
 *
 * @param custom 可选的自定义单元格格式化器定义列表
 * @returns 按名称索引的格式化器只读注册表
 * @throws {RetikzTableError} 当存在同名格式化器定义时抛出
 */
export const resolveCellFormatterRegistry = (
  custom?: ReadonlyArray<AnyCellFormatterDefinition>,
): ReadonlyMap<string, AnyCellFormatterDefinition> => {
  const registry = new Map<string, AnyCellFormatterDefinition>();

  for (const definition of [...BUILTIN_CELL_FORMATTERS, ...(custom ?? [])]) {
    if (registry.has(definition.name)) {
      throw new RetikzTableError(`duplicate cell formatter registration: "${definition.name}"`);
    }

    registry.set(definition.name, definition);
  }

  return registry;
};

/**
 * 从注册表中查找指定名称的单元格格式化器定义
 *
 * @param name 格式化器注册名
 * @param registry 已解析的格式化器注册表
 * @returns 匹配的格式化器定义
 * @throws {RetikzTableError} 当指定名称未在注册表中注册时抛出
 */
export const requireCellFormatterDefinition = (
  name: string,
  registry: ReadonlyMap<string, AnyCellFormatterDefinition>,
): AnyCellFormatterDefinition => {
  const definition = registry.get(name);
  if (definition !== undefined) return definition;

  throw new RetikzTableError(
    `Cell formatter "${name}" is not registered; pass a definition via options.formatterDefinitions`,
  );
};
