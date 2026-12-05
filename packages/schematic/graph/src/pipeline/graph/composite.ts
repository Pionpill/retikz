import type { CompositeDefinition, CompositeCoreProviderKey, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { blockProviders } from '@retikz/standard/block';
import type { output } from 'zod';

import type { GraphDefinitionOptions } from '../../contract';
import type { GraphDefinitionRegistries } from '../../providers';
import { resolveGraphDefinitionOptions, resolveGraphRuntimeOptions } from '../../providers';
import { GraphSchema } from '../../schemas';
import { GRAPH_NAMESPACE, GraphType } from '../../shared';
import { entityProviderKey } from '../entity';
import { groupProviderKey } from '../group';
import { relationProviderKey } from '../relation';
import { createCompileGraph } from './compile';

/** 用已解析 registries 创建 Graph Composite Definition */
export const createGraphDefinitionFromOptions = (
  options: GraphDefinitionRegistries,
): CompositeDefinition<output<typeof GraphSchema>, typeof GRAPH_NAMESPACE, typeof GraphType.Graph> =>
  defineComposite<typeof GRAPH_NAMESPACE, typeof GraphType.Graph, output<typeof GraphSchema>>({
    namespace: GRAPH_NAMESPACE,
    type: GraphType.Graph,
    schema: GraphSchema,
    compile: createCompileGraph(options),
  });

/** 创建使用指定 registries 的 Graph Composite Definition */
export const createGraphDefinition = (
  options: GraphDefinitionOptions = {},
): CompositeDefinition<output<typeof GraphSchema>, typeof GRAPH_NAMESPACE, typeof GraphType.Graph> =>
  createGraphDefinitionFromOptions(resolveGraphDefinitionOptions(options));

/** 使用内置 registries 的默认 Graph Composite Definition */
export const graphDefinition: CompositeDefinition<
  output<typeof GraphSchema>,
  typeof GRAPH_NAMESPACE,
  typeof GraphType.Graph
> = createGraphDefinition();

/** Graph Composite provider 的公开完整 key */
export const graphProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: GRAPH_NAMESPACE,
  type: GraphType.Graph,
});

/** 合并 Graph 提供者参数并创建唯一定义 */
const makeGraphDefinition: CoreDependencyProvider<GraphDefinitionOptions>['makeDefinition'] = contributions =>
  createGraphDefinitionFromOptions(resolveGraphRuntimeOptions(contributions));

/** 创建携带当前 Graph definition options 的 Graph provider */
export const createGraphProvider = (
  options: GraphDefinitionOptions = {},
): CoreDependencyProvider<GraphDefinitionOptions> =>
  Object.freeze({
    key: graphProviderKey,
    dependencies: Object.freeze([
      entityProviderKey,
      relationProviderKey,
      groupProviderKey,
      ...blockProviders.map(provider => provider.key),
    ]),
    params: options,
    makeDefinition: makeGraphDefinition,
  });

/** 使用内置 Graph registries 的默认 Graph provider */
export const graphProvider = createGraphProvider();
