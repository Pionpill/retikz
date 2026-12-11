import type { GraphThemeDefinition } from './types';

/**
 * 声明一条可供 `GraphDefinitionOptions.graphThemeDefinitions` 注册的 Graph 主题定义
 *
 * @param definition Graph 主题定义
 * @returns 原样返回传入的定义对象，用于提供类型推断与约束检查
 */
export const defineGraphTheme = (definition: GraphThemeDefinition): GraphThemeDefinition => definition;
