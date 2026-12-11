import type { CoreDependencyProvider, CoreProviderContribution, CompositeCoreProviderKey } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { createGraphProviders, graphProviderKey } from '@retikz/graph';
import { overlayLayoutProvider, flexLayoutProvider } from '@retikz/layout';
import { legendProvider } from '@retikz/standard/presentation';

import type { BranchDiagramDefinitionOptions } from '../contract';
import { resolveBranchDefinitionOptions } from '../providers';
import { BranchDiagramArtifactSchema, BranchDiagramSchema } from '../schema';
import { compileBranchDiagram } from './compile';

/** Branch 分支图复合组件提供者的唯一标识键 */
export const branchDiagramProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: 'diagram',
  type: 'branch',
});

const makeDefinition: CoreDependencyProvider<BranchDiagramDefinitionOptions>['makeDefinition'] = optionSets => {
  const { definition, options } = resolveBranchDefinitionOptions(optionSets);

  return defineComposite({
    namespace: 'diagram',
    type: 'branch',
    schema: BranchDiagramSchema,
    artifactSchema: BranchDiagramArtifactSchema,
    compile: (source, context) => compileBranchDiagram(source, context, definition, options),
  });
};

/**
 * 创建携带布局与主题扩展配置的 Branch 分支图依赖提供者
 *
 * @param options 可选的 Branch、Diagram 与 Graph 扩展配置，默认为空对象
 * @returns 声明了 Graph、Overlay、Flex 与 Legend 依赖的提供者
 */
export const createBranchDiagramProvider = (
  options: BranchDiagramDefinitionOptions = {},
): CoreDependencyProvider<BranchDiagramDefinitionOptions> => ({
  key: branchDiagramProviderKey,
  dependencies: [graphProviderKey, overlayLayoutProvider.key, flexLayoutProvider.key, legendProvider.key],
  params: options,
  makeDefinition,
});

/**
 * 创建包含 Branch 分支图及其全部 Graph、布局与图例传递依赖的完整提供者贡献
 *
 * @param options 可选的 Branch、Diagram 与 Graph 扩展配置，默认为空对象
 * @returns 可直接传入场景编译器的 `CoreProviderContribution`
 */
export const createBranchDiagramProviderContribution = (
  options: BranchDiagramDefinitionOptions = {},
): CoreProviderContribution => ({
  roots: [branchDiagramProviderKey],
  providers: [
    ...createGraphProviders(options),
    overlayLayoutProvider,
    legendProvider,
    createBranchDiagramProvider(options),
  ],
});
