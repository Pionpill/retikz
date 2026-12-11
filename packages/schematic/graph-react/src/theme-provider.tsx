import type { GraphThemeDefinition } from '@retikz/graph';
import type { FC, ReactNode } from 'react';
import { useMemo } from 'react';

import { GraphThemeDefinitionsContext, useGraphThemeDefinitions } from './theme-context';

/** `<GraphThemeProvider>` 组件属性 */
export type GraphThemeProviderProps = {
  /** 注入当前子树的 Graph 主题定义列表；嵌套 Provider 时会追加在父级定义之后 */
  graphThemeDefinitions?: ReadonlyArray<GraphThemeDefinition>;
  /** 可消费当前主题定义上下文的 React 子树 */
  children?: ReactNode;
};

/**
 * 为子树中独立渲染的 `<Graph>` 组件注入共享的 Graph 主题定义，支持多层嵌套累加
 *
 * @param props 主题定义列表与子元素
 * @returns 包装后的 Context Provider 元素
 */
export const GraphThemeProvider: FC<GraphThemeProviderProps> = props => {
  const { graphThemeDefinitions, children } = props;
  const parent = useGraphThemeDefinitions();
  const merged = useMemo(() => {
    if (parent === undefined) return graphThemeDefinitions;
    if (graphThemeDefinitions === undefined) return parent;
    return [...parent, ...graphThemeDefinitions];
  }, [parent, graphThemeDefinitions]);

  return <GraphThemeDefinitionsContext.Provider value={merged}>{children}</GraphThemeDefinitionsContext.Provider>;
};
