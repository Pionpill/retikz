import { RetikzExtensionError, RetikzExtensionErrorCode } from '../errors';
import type { RibbonWidthProfileDefinition } from './profile-types';

/**
 * 合并内置与自定义流带宽度函数定义并生成按名称索引的只读注册表
 * @description 同名且指向同一定义对象引用时允许重复传入；若同名指向不同定义对象则视为冲突并报错
 * @param builtins 内置宽度函数定义列表
 * @param custom 追加的自定义宽度函数定义列表，默认为空数组
 * @returns 以宽度函数 `name` 为键的只读注册表
 * @throws 当任意宽度函数名称为空或仅含空白字符，或同一名称对应多个不同定义对象时抛出 `RetikzExtensionError`（错误码 `RegistryConflict`）
 */
export const resolveRibbonWidthProfileRegistry = (
  builtins: ReadonlyArray<RibbonWidthProfileDefinition>,
  custom: ReadonlyArray<RibbonWidthProfileDefinition> = [],
): ReadonlyMap<string, RibbonWidthProfileDefinition> => {
  const registry = new Map<string, RibbonWidthProfileDefinition>();

  for (const definition of [...builtins, ...custom]) {
    if (definition.name.trim() === '')
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.RegistryConflict,
        message: 'Ribbon profile name must be non-blank.',
        details: { name: definition.name },
      });
    const previous = registry.get(definition.name);
    if (previous !== undefined && previous !== definition) {
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.RegistryConflict,
        message: `Ribbon width profile '${definition.name}' is defined more than once.`,
        details: { name: definition.name },
      });
    }

    registry.set(definition.name, definition);
  }

  return registry;
};
