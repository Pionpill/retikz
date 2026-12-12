import type { PlotThemeDefinition } from '../../contract';
import { RetikzPlotError } from '../../error';

/**
 * 根据传入的 Plot 主题定义列表构建按名称索引的注册表
 * @param custom 自定义 Plot 主题定义列表；省略时返回空注册表
 * @returns 按主题名称索引的只读注册表
 * @throws {RetikzPlotError} 当存在同名主题重复注册时抛出
 */
export const resolvePlotThemeRegistry = (
  custom: ReadonlyArray<PlotThemeDefinition> | undefined = undefined,
): ReadonlyMap<string, PlotThemeDefinition> => {
  const registry = new Map<string, PlotThemeDefinition>();

  for (const definition of custom ?? []) {
    if (registry.has(definition.name)) {
      throw new RetikzPlotError(`Plot theme '${definition.name}' is already registered.`);
    }

    registry.set(definition.name, definition);
  }

  return registry;
};
