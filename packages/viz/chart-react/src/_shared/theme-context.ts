import type { ChartThemeDefinition } from '@retikz/chart';
import { createContext, useContext } from 'react';

/** 向图表子树传递命名 Chart 主题定义的 React 上下文 */
export const ChartThemeDefinitionsContext = createContext<ReadonlyArray<ChartThemeDefinition> | undefined>(undefined);

/**
 * 读取当前上下文中注入的命名 Chart 主题定义列表
 * @returns 来自最近外层 `ChartThemeProvider` 的主题定义数组，未包裹时返回 `undefined`
 */
export const useChartThemeDefinitions = (): ReadonlyArray<ChartThemeDefinition> | undefined =>
  useContext(ChartThemeDefinitionsContext);
