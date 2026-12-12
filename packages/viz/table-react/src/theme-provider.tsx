import type { TableThemeDefinition } from '@retikz/table';
import type { FC, ReactNode } from 'react';
import { useMemo } from 'react';

import { TableThemeDefinitionsContext, useTableThemeDefinitions } from './theme-context';

/** `<TableThemeProvider>` 表格主题上下文组件的属性 */
export type TableThemeProviderProps = {
  /** 当前子树可用的表格主题样式定义，会追加在父级主题定义之后 */
  tableThemeDefinitions?: ReadonlyArray<TableThemeDefinition>;
  /** 消费当前表格主题定义的 React 子节点 */
  children?: ReactNode;
};

/** 为子树内的独立表格组件注入表格主题定义，支持嵌套合并 */
export const TableThemeProvider: FC<TableThemeProviderProps> = props => {
  const { tableThemeDefinitions, children } = props;
  const parent = useTableThemeDefinitions();
  const merged = useMemo(() => {
    if (parent === undefined) return tableThemeDefinitions;
    if (tableThemeDefinitions === undefined) return parent;
    return [...parent, ...tableThemeDefinitions];
  }, [parent, tableThemeDefinitions]);

  return <TableThemeDefinitionsContext.Provider value={merged}>{children}</TableThemeDefinitionsContext.Provider>;
};
