import type { PlotThemeDefinition } from './types';

/**
 * 定义命名 Plot 主题解析器
 * @param definition 关联 Core 主题名称与 Plot 视觉默认值解析回调的定义对象
 * @returns 原样返回传入的 Plot 主题定义
 */
export const definePlotTheme = (definition: PlotThemeDefinition): PlotThemeDefinition => definition;
