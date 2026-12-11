import type { GraphThemeDefinition } from '@retikz/graph';
import { createContext, useContext } from 'react';

/** 向子树内独立渲染的 `<Graph>` 传递默认 Graph 主题定义的 React Context */
export const GraphThemeDefinitionsContext = createContext<ReadonlyArray<GraphThemeDefinition> | undefined>(undefined);

/**
 * 读取当前 React 上下文中由 `<GraphThemeProvider>` 注入的 Graph 主题定义列表
 *
 * @returns 上下文中的主题定义数组；未处于 Provider 内部时返回 `undefined`
 */
export const useGraphThemeDefinitions = (): ReadonlyArray<GraphThemeDefinition> | undefined =>
  useContext(GraphThemeDefinitionsContext);
