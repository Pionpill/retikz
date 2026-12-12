import type { ChartThemeDefinition } from '@retikz/chart';
import type { FC, ReactNode } from 'react';
import { useMemo } from 'react';

import { ChartThemeDefinitionsContext, useChartThemeDefinitions } from '../_shared';

/** `ChartThemeProvider` 组件的属性 */
export type ChartThemeProviderProps = Readonly<{
  /** 提供给子树内图表组件使用的命名 Chart 主题定义列表 */
  chartThemeDefinitions?: ReadonlyArray<ChartThemeDefinition>;
  /** 在当前 Chart 主题定义上下文中渲染的子节点 */
  children?: ReactNode;
}>;

/** 向子树内的独立图表组件注入命名 Chart 主题定义，嵌套使用时按由外到内顺序累加 */
export const ChartThemeProvider: FC<ChartThemeProviderProps> = props => {
  const { chartThemeDefinitions, children } = props;
  const parent = useChartThemeDefinitions();
  const merged = useMemo(() => {
    if (parent === undefined) return chartThemeDefinitions;
    if (chartThemeDefinitions === undefined) return parent;
    return [...parent, ...chartThemeDefinitions];
  }, [parent, chartThemeDefinitions]);

  return <ChartThemeDefinitionsContext.Provider value={merged}>{children}</ChartThemeDefinitionsContext.Provider>;
};
