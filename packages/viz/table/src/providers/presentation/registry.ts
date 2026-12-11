import type { AnyCellPresentationDefinition } from '../../contract';
import { RetikzTableError } from '../../error';
import { BUILTIN_CELL_PRESENTATIONS } from './definitions';

/**
 * 合并内置与自定义单元格呈现器定义并构建只读注册表
 *
 * @param custom 可选的自定义单元格呈现器定义列表
 * @returns 按名称索引的呈现器只读注册表
 * @throws {RetikzTableError} 当存在同名呈现器定义时抛出
 */
export const resolveCellPresentationRegistry = (
  custom?: ReadonlyArray<AnyCellPresentationDefinition>,
): ReadonlyMap<string, AnyCellPresentationDefinition> => {
  const registry = new Map<string, AnyCellPresentationDefinition>();

  for (const definition of [...BUILTIN_CELL_PRESENTATIONS, ...(custom ?? [])]) {
    if (registry.has(definition.name)) {
      throw new RetikzTableError(`duplicate cell presentation registration: "${definition.name}"`);
    }

    registry.set(definition.name, definition);
  }

  return registry;
};

/**
 * 从注册表中查找指定名称的单元格呈现器定义
 *
 * @param name 呈现器注册名
 * @param registry 已解析的呈现器注册表
 * @returns 匹配的呈现器定义
 * @throws {RetikzTableError} 当指定名称未在注册表中注册时抛出
 */
export const requireCellPresentationDefinition = (
  name: string,
  registry: ReadonlyMap<string, AnyCellPresentationDefinition>,
): AnyCellPresentationDefinition => {
  const definition = registry.get(name);
  if (definition !== undefined) return definition;

  throw new RetikzTableError(
    `Cell presentation "${name}" is not registered; pass a definition via options.presentationDefinitions`,
  );
};
