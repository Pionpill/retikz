import type { PlotThemeDefinition } from '@retikz/plot';
import { createContext, useContext } from 'react';

/** 向 Plot 后代传递主题定义的上下文 */
export const PlotThemeDefinitionsContext = createContext<ReadonlyArray<PlotThemeDefinition> | undefined>(undefined);

/**
 * 读取当前上下文中注入的 Plot 主题定义列表
 * @returns 上下文中的 Plot 主题定义数组；未注入时返回 `undefined`
 */
export const usePlotThemeDefinitions = (): ReadonlyArray<PlotThemeDefinition> | undefined =>
  useContext(PlotThemeDefinitionsContext);
