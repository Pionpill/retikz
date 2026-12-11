import type { FlowThemeDefinition } from './types';

/**
 * 声明一条可供 `FlowDiagramDefinitionOptions.flowThemeDefinitions` 注册的 Flow 主题定义
 *
 * @param definition Flow 主题定义
 * @returns 原样返回传入的定义对象，用于提供类型推断与约束检查
 */
export const defineFlowTheme = (definition: FlowThemeDefinition): FlowThemeDefinition => definition;
