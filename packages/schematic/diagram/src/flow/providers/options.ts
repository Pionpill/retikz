import type { GraphDefinitionOptions } from '@retikz/graph';
import { mergeGraphDefinitionOptions } from '@retikz/graph';

import type { DiagramThemeDefinition } from '../../_diagram';
import { resolveDiagramThemeRegistry } from '../../_diagram';
import { RetikzDiagramError, RetikzDiagramErrorCode } from '../../errors';
import type { FlowDiagramDefinitionOptions, FlowThemeDefinition } from '../contract';
import type { FlowLayoutRegistryResolution } from './layout';
import { resolveFlowLayoutRegistry } from './layout';
import { resolveFlowThemeRegistry } from './theme';

type NamedDefinition = Readonly<{ name: string }>;

const mergeNamedDefinitions = <TDefinition extends NamedDefinition>(
  optionSets: ReadonlyArray<FlowDiagramDefinitionOptions>,
  selectDefinitions: (options: FlowDiagramDefinitionOptions) => ReadonlyArray<TDefinition> | undefined,
  capability: string,
): ReadonlyArray<TDefinition> => {
  const definitionsByName = new Map<string, TDefinition>();

  for (const options of optionSets) {
    for (const definition of selectDefinitions(options) ?? []) {
      const existingDefinition = definitionsByName.get(definition.name);
      if (existingDefinition === undefined) {
        definitionsByName.set(definition.name, definition);
        continue;
      }

      if (!Object.is(existingDefinition, definition)) {
        throw new RetikzDiagramError({
          code: RetikzDiagramErrorCode.ProviderDefinitionDuplicate,
          message: `${capability} '${definition.name}' received different definition objects in one provider assembly.`,
          details: { capability, key: definition.name },
        });
      }
    }
  }

  return [...definitionsByName.values()];
};

const mergeDefaultFlowLayout = (optionSets: ReadonlyArray<FlowDiagramDefinitionOptions>): string | undefined => {
  const names = [...new Set(optionSets.flatMap(options => options.defaultFlowLayout ?? []))];
  if (names.length <= 1) return names[0];

  throw new RetikzDiagramError({
    code: RetikzDiagramErrorCode.ProviderDefinitionInvalid,
    message: 'Flow Diagram provider assembly received conflicting default Flow Layout names.',
    details: { capability: 'flow-layout', availableKeys: names },
  });
};

const graphOptionsOf = (options: FlowDiagramDefinitionOptions): GraphDefinitionOptions => ({
  entityRoles: options.entityRoles,
  entityKinds: options.entityKinds,
  entityPredicates: options.entityPredicates,
  relationRoles: options.relationRoles,
  relationKinds: options.relationKinds,
  relationPredicates: options.relationPredicates,
  graphThemeDefinitions: options.graphThemeDefinitions,
});

/** 单次 Flow 流程图编译共享的已解析主题、布局与 Graph 扩展注册表集合 */
export type FlowDiagramDefinitionRegistries = Readonly<{
  /** 按名称索引的 Diagram 外框与标题区主题注册表 */
  diagramThemeDefinitions: ReadonlyMap<string, DiagramThemeDefinition>;
  /** 按名称索引的 Flow 默认配置主题注册表 */
  flowThemeDefinitions: ReadonlyMap<string, FlowThemeDefinition>;
  /** 已校验的 Flow 布局注册表及选定的默认布局 */
  flowLayouts: FlowLayoutRegistryResolution;
  /** 合并去重后的 Graph 扩展定义配置 */
  graph: GraphDefinitionOptions;
}>;

/**
 * 合并多处来源贡献的 Flow、Diagram 与 Graph 扩展配置，并构建本次编译共享的注册表集合
 *
 * @param optionSets 各提供者贡献的扩展配置集合
 * @returns 合并并校验完成的注册表集合
 * @throws {RetikzDiagramError} 存在同名冲突定义、冲突默认布局名或未注册默认布局时抛出对应错误码
 */
export const resolveFlowDiagramDefinitionOptions = (
  optionSets: ReadonlyArray<FlowDiagramDefinitionOptions>,
): FlowDiagramDefinitionRegistries => {
  const diagramThemeDefinitions = mergeNamedDefinitions(
    optionSets,
    options => options.diagramThemeDefinitions,
    'diagram-theme',
  );
  const flowThemeDefinitions = mergeNamedDefinitions(optionSets, options => options.flowThemeDefinitions, 'flow-theme');
  const flowLayouts = mergeNamedDefinitions(optionSets, options => options.flowLayouts, 'flow-layout');
  const defaultFlowLayout = mergeDefaultFlowLayout(optionSets);

  return {
    diagramThemeDefinitions: resolveDiagramThemeRegistry(diagramThemeDefinitions),
    flowThemeDefinitions: resolveFlowThemeRegistry(flowThemeDefinitions),
    flowLayouts: resolveFlowLayoutRegistry({ flowLayouts, defaultFlowLayout }),
    graph: mergeGraphDefinitionOptions(optionSets.map(graphOptionsOf)),
  };
};
