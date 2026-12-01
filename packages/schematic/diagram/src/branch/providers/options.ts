import { mergeGraphDefinitionOptions } from '@retikz/graph';

import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../errors';
import type { BranchDiagramDefinitionOptions, BranchLayoutDefinition } from '../contract';
import { lanesBranchLayoutDefinition } from './lanes';

/** 合并 Branch 布局注册表与运行时定义装配 */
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
