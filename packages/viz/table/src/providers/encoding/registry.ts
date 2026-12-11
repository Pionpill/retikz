import type { AnyCellVisualScaleDefinition } from '../../contract';
import { RetikzTableError } from '../../error';
import { BUILTIN_CELL_VISUAL_SCALES } from './definitions';

/**
 * 合并内置与自定义单元格视觉比例尺定义并构建只读注册表
 *
 * @param custom 可选的自定义单元格视觉比例尺定义列表
 * @returns 按名称索引的视觉比例尺只读注册表
 * @throws {RetikzTableError} 当存在同名视觉比例尺定义时抛出
 */
export const resolveCellVisualScaleRegistry = (
  custom?: ReadonlyArray<AnyCellVisualScaleDefinition>,
): ReadonlyMap<string, AnyCellVisualScaleDefinition> => {
  const registry = new Map<string, AnyCellVisualScaleDefinition>();

  for (const definition of [...BUILTIN_CELL_VISUAL_SCALES, ...(custom ?? [])]) {
    if (registry.has(definition.name)) {
      throw new RetikzTableError(`duplicate cell visual scale registration: "${definition.name}"`);
    }

    registry.set(definition.name, definition);
  }

  return registry;
};

/**
 * 从注册表中查找指定名称的单元格视觉比例尺定义
 *
 * @param name 视觉比例尺注册名
 * @param registry 已解析的视觉比例尺注册表
 * @returns 匹配的视觉比例尺定义
 * @throws {RetikzTableError} 当指定名称未在注册表中注册时抛出
 */
export const requireCellVisualScaleDefinition = (
  name: string,
  registry: ReadonlyMap<string, AnyCellVisualScaleDefinition>,
): AnyCellVisualScaleDefinition => {
  const definition = registry.get(name);
  if (definition !== undefined) return definition;

  throw new RetikzTableError(
    `Cell visual scale "${name}" is not registered; pass a definition via options.visualScaleDefinitions`,
  );
};
