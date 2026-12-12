import { RetikzExtensionError, RetikzExtensionErrorCode } from '../errors';
import { defineRibbonCap } from './cap-define';
import type { RibbonCapDefinition } from './cap-types';

/**
 * 合并内置与自定义流带端帽定义并生成按名称索引的只读注册表
 * @param builtins 内置端帽定义列表
 * @param custom 追加的自定义端帽定义列表，默认为空数组
 * @returns 以端帽 `name` 为键的只读端帽注册表
 * @throws 当任意端帽名称为空或仅含空白字符，或存在重复端帽名称时抛出 `RetikzExtensionError`（错误码 `RegistryConflict`）
 */
export const resolveRibbonCapRegistry = (
  builtins: ReadonlyArray<RibbonCapDefinition>,
  custom: ReadonlyArray<RibbonCapDefinition> = [],
): ReadonlyMap<string, RibbonCapDefinition> => {
  const registry = new Map<string, RibbonCapDefinition>();

  for (const definition of [...builtins, ...custom]) {
    if (definition.name.trim() === '')
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.RegistryConflict,
        message: 'Ribbon cap name must be non-blank.',
        details: { name: definition.name },
      });
    defineRibbonCap(definition);
    if (registry.has(definition.name))
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.RegistryConflict,
        message: `Ribbon cap '${definition.name}' is defined more than once.`,
        details: { name: definition.name },
      });

    registry.set(definition.name, definition);
  }

  return registry;
};
