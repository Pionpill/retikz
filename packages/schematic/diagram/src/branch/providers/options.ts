import { mergeGraphDefinitionOptions } from '@retikz/graph';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../errors';
import type { BranchDiagramDefinitionOptions, BranchLayoutDefinition } from '../contract';
import { lanesBranchLayoutDefinition } from './lanes';

/**
 * 合并多处来源贡献的 Branch 布局与主题选项，校验注册表唯一性并选定默认布局定义
 *
 * @param optionSets 各提供者贡献的 Branch 配置集合
 * @returns 选定的默认布局定义与合并后的 Graph/Diagram 选项
 * @throws {RetikzDiagramError} 布局名空白或存在多个冲突默认布局时抛出 `DIAGRAM_PROVIDER_DEFINITION_INVALID`；同名布局冲突时抛出 `DIAGRAM_PROVIDER_DEFINITION_DUPLICATE`；默认布局未注册时抛出 `DIAGRAM_PROVIDER_DEFINITION_NOT_REGISTERED`
 */
export const resolveBranchDefinitionOptions = (optionSets: ReadonlyArray<BranchDiagramDefinitionOptions>) => {
  const registry = new Map<string, BranchLayoutDefinition>([
    [lanesBranchLayoutDefinition.name, lanesBranchLayoutDefinition],
  ]);
  const names = new Set<string>();

  for (const options of optionSets) {
    if (options.defaultBranchLayout !== undefined) names.add(options.defaultBranchLayout);

    for (const definition of options.branchLayouts ?? []) {
      if (!definition.name.trim())
        throw new RetikzDiagramError({
          code: RetikzDiagramErrorCode.ProviderDefinitionInvalid,
          message: 'Branch layout name must be non-blank.',
          details: { key: definition.name },
        });
      const previous = registry.get(definition.name);
      if (previous !== undefined && previous !== definition)
        throw new RetikzDiagramError({
          code: RetikzDiagramErrorCode.ProviderDefinitionDuplicate,
          message: `Duplicate Branch layout '${definition.name}'.`,
          details: { key: definition.name },
        });

      registry.set(definition.name, definition);
    }
  }

  if (names.size > 1)
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.ProviderDefinitionInvalid,
      message: 'Conflicting default Branch layouts.',
      details: { availableKeys: [...names] },
    });

  const name = [...names][0] ?? lanesBranchLayoutDefinition.name;
  const definition = registry.get(name);
  if (definition === undefined)
    throw new RetikzDiagramError({
      code: RetikzDiagramErrorCode.ProviderDefinitionNotRegistered,
      message: `Unknown Branch layout '${name}'.`,
      details: { key: name, availableKeys: [...registry.keys()] },
    });

  const options: BranchDiagramDefinitionOptions = {
    ...mergeGraphDefinitionOptions(optionSets),
    diagramThemeDefinitions: [...new Set(optionSets.flatMap(value => value.diagramThemeDefinitions ?? []))],
  };

  return { definition, options };
};
