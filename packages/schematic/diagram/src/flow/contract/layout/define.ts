import type { FlowLayoutDefinition } from './types';

/**
 * 声明一条可供 `FlowDiagramDefinitionOptions.flowLayouts` 注册的同步 Flow 布局定义
 *
 * @param definition 完整的 Flow 布局定义
 * @returns 原样返回传入的定义对象，用于提供类型推断与约束检查
 */
export const defineFlowLayout = (definition: FlowLayoutDefinition): FlowLayoutDefinition => definition;
