import type { AnyCoordinateDefinition } from '../../contract';
import { extractCoordinateType } from '../../contract';
import { RetikzPlotError } from '../../error';
import { CustomCoordinateSchema } from '../../schemas';
import { BUILTIN_COORDINATES } from './private';

/**
 * 解析坐标系 registry
 * @description 内置坐标系总是先注册；用户自定义 definition 不能覆盖内置 type，也不能彼此重复。
 *   返回值是一次 lowering 使用的完整 registry，后续通过 coordinate.type 找到 definition，再由该 definition.schema parse
 *   operation，并调用 definition.resolve 得到运行时 frame
 * @param custom 自定义坐标定义；省略时仅注册内置坐标系
 * @returns 按坐标类型索引的完整定义表
 * @throws {RetikzPlotError} Schema 缺少非空字面量 type、位置角色重复或注册类型冲突
 */
export const resolveCoordinateRegistry = (
  custom?: ReadonlyArray<AnyCoordinateDefinition>,
): Map<string, AnyCoordinateDefinition> => {
  /** 校验坐标系定位角色可作为稳定、无歧义的 encoding key */
  const assertCoordinateRoles = (type: string, roles: ReadonlyArray<string>): void => {
    const seen = new Set<string>();

    for (const role of roles) {
      if (seen.has(role)) {
        throw new RetikzPlotError(`plot: coordinate "${type}" has duplicate coordinate role: "${role}"`);
      }

      seen.add(role);
    }
  };

  const registry = new Map<string, AnyCoordinateDefinition>();

  for (const def of BUILTIN_COORDINATES) {
    const type = extractCoordinateType(def.schema);
    assertCoordinateRoles(type, def.roles);
    registry.set(type, def);
  }

  for (const def of custom ?? []) {
    const type = extractCoordinateType(def.schema);
    assertCoordinateRoles(type, def.roles);
    if (registry.has(type)) {
      throw new RetikzPlotError(`plot: duplicate coordinate registration: "${type}"`);
    }

    if (!CustomCoordinateSchema.shape.type.safeParse(type).success)
      throw new RetikzPlotError(`plot: invalid custom coordinate type: "${type}"`);
    registry.set(type, def);
  }

  return registry;
};
