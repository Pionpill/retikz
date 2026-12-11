import type { BranchDiagramDefinitionOptions } from '@retikz/diagram/branch';

/**
 * 从配置对象中提取 Branch、Diagram 与 Graph 扩展定义字段，供依赖提供者装配使用
 *
 * @param props 包含扩展定义字段的配置对象
 * @returns 仅包含扩展定义字段的新对象
 */
export const branchDiagramDefinitionOptionsOf = (
  props: BranchDiagramDefinitionOptions,
): BranchDiagramDefinitionOptions => ({
  diagramThemeDefinitions: props.diagramThemeDefinitions,
  branchLayouts: props.branchLayouts,
  defaultBranchLayout: props.defaultBranchLayout,
  entityRoles: props.entityRoles,
  entityKinds: props.entityKinds,
  entityPredicates: props.entityPredicates,
  relationRoles: props.relationRoles,
  relationKinds: props.relationKinds,
  relationPredicates: props.relationPredicates,
  graphThemeDefinitions: props.graphThemeDefinitions,
});
