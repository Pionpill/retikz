import type { ChartThemeDefinition } from '@retikz/chart';

/**
 * 将外层上下文中的 Chart 主题定义与当前组件显式传入的定义合并，显式定义排在后方优先覆盖
 * @param definitions 当前图表组件显式传入的命名主题定义
 * @param ambient 从 `ChartThemeProvider` 上下文继承的命名主题定义
 * @returns 合并后的主题定义列表，两者均为空时返回 `definitions`
 */
export const mergeThemeDefinitions = (
  definitions: ReadonlyArray<ChartThemeDefinition> | undefined,
  ambient: ReadonlyArray<ChartThemeDefinition> | undefined,
): ReadonlyArray<ChartThemeDefinition> | undefined => {
  if (ambient === undefined || ambient.length === 0) return definitions;
  return definitions === undefined ? ambient : [...ambient, ...definitions];
};
