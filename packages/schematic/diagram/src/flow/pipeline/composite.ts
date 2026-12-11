import type { CompositeCoreProviderKey, CompositeDefinition, CoreDependencyProvider } from '@retikz/core';
import { defineComposite } from '@retikz/core';
import { graphProviderKey } from '@retikz/graph';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';
import { legendProvider } from '@retikz/standard/presentation';

import { DIAGRAM_NAMESPACE } from '../../_diagram';
import type { FlowDiagramDefinitionOptions } from '../contract';
import type { FlowDiagramDefinitionRegistries } from '../providers';
import { resolveFlowDiagramDefinitionOptions } from '../providers';
import type { FlowDiagramArtifact, IRFlowDiagram } from '../schemas';
import { FlowDiagramArtifactSchema, FlowDiagramSchema } from '../schemas';
import { FLOW_TYPE } from '../shared';
import { createCompileFlowDiagram } from './flow';

/** 基于已解析的 Flow 注册表创建 Flow 流程图复合组件定义 */
const createFlowDiagramDefinitionFromOptions = (
  options: FlowDiagramDefinitionRegistries,
): CompositeDefinition<IRFlowDiagram, typeof DIAGRAM_NAMESPACE, typeof FLOW_TYPE, FlowDiagramArtifact> =>
  defineComposite({
    namespace: DIAGRAM_NAMESPACE,
    type: FLOW_TYPE,
    schema: FlowDiagramSchema,
    artifactSchema: FlowDiagramArtifactSchema,
    compile: createCompileFlowDiagram(options),
  });

/** 使用内置主题与布局注册表的默认 Flow 流程图复合组件定义 */
export const flowDiagramDefinition: CompositeDefinition<
  IRFlowDiagram,
  typeof DIAGRAM_NAMESPACE,
  typeof FLOW_TYPE,
  FlowDiagramArtifact
> = createFlowDiagramDefinitionFromOptions(resolveFlowDiagramDefinitionOptions([{}]));

/** Flow 流程图复合组件提供者的唯一标识键 */
export const flowDiagramProviderKey: CompositeCoreProviderKey = Object.freeze({
  capability: 'composite',
  namespace: DIAGRAM_NAMESPACE,
  type: FLOW_TYPE,
});

const makeFlowDiagramDefinition: CoreDependencyProvider<FlowDiagramDefinitionOptions>['makeDefinition'] =
  contributions => createFlowDiagramDefinitionFromOptions(resolveFlowDiagramDefinitionOptions(contributions));

/**
 * 创建携带指定 Flow、Diagram 与 Graph 扩展配置的 Flow 流程图依赖提供者
 *
 * @param options 可选的布局、主题与 Graph 扩展配置，默认为空对象
 * @returns 声明了 Graph、Flex、Grid 与 Legend 依赖的提供者
 */
export const createFlowDiagramProvider = (
  options: FlowDiagramDefinitionOptions = {},
): CoreDependencyProvider<FlowDiagramDefinitionOptions> =>
  Object.freeze({
    key: flowDiagramProviderKey,
    dependencies: Object.freeze([graphProviderKey, flexLayoutProvider.key, gridLayoutProvider.key, legendProvider.key]),
    params: options,
    makeDefinition: makeFlowDiagramDefinition,
  });
