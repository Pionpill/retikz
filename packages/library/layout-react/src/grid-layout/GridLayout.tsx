import type { InputGridLayoutConfig } from '@retikz/layout';
import { LayoutItemKind } from '@retikz/layout';
import type { GridLayoutOptions } from '@retikz/layout-vanilla';
import { gridLayoutInputEmbedAdapter } from '@retikz/layout-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import { LayoutDisplayName } from '../display-name';
import type { LayoutEmbeddableComponent } from '../shared';
import { createInputLayoutItems } from '../shared';

/** Grid 布局的 React 属性 */
export type GridLayoutProps = Omit<InputGridLayoutConfig, 'children'> &
  Readonly<{
    /** 归一化时保留的不透明声明数据 */
    authoring?: unknown;
    /** 必须由 Grid 类型布局项目组成的子元素；省略时容器为空
     * @default []
     */
    children?: ReactNode;
  }>;

/** 将 React GridLayoutItem children 组装为 Vanilla GridLayout 输入 */
const createGridLayoutInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { authoring: _authoring, children, ...input } = props as GridLayoutProps;
  void _authoring;
  const collected = createInputLayoutItems(children, LayoutItemKind.Grid, context);

  return { ...input, children: collected } satisfies GridLayoutOptions;
};

const GridLayoutComponent: FC<GridLayoutProps> = () => null;

/** Layout Grid 布局的 React 声明组件 */
export const GridLayout = GridLayoutComponent as LayoutEmbeddableComponent<GridLayoutProps>;

GridLayout.displayName = LayoutDisplayName.GridLayout;
GridLayout.isTier2Embeddable = true;
GridLayout.inputEmbedAdapter = gridLayoutInputEmbedAdapter;
GridLayout.createInputEmbedProps = createGridLayoutInput;
