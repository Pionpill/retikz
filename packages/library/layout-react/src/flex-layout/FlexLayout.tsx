import { LayoutItemKind } from '@retikz/layout';
import type { FlexLayoutOptions } from '@retikz/layout-vanilla';
import { flexLayoutInputEmbedAdapter } from '@retikz/layout-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import type { LayoutEmbeddableComponent } from '../_shared';
import { createInputLayoutItems } from '../_shared';
import { LayoutDisplayName } from '../display-name';

/** Flex 布局的 React 属性 */
export type FlexLayoutProps = Omit<FlexLayoutOptions, 'children'> &
  Readonly<{
    /** 归一化时保留的不透明声明数据 */
    authoring?: unknown;
    /** 必须由 Flex 类型布局项目组成的子元素；省略时容器为空
     * @default []
     */
    children?: ReactNode;
  }>;

/** 将 React FlexLayoutItem children 组装为 Vanilla FlexLayout 输入 */
const createFlexLayoutInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { authoring: _authoring, children, ...input } = props as FlexLayoutProps;
  void _authoring;
  const collected = createInputLayoutItems(children, LayoutItemKind.Flex, context);

  return { ...input, children: collected } satisfies FlexLayoutOptions;
};

const FlexLayoutComponent: FC<FlexLayoutProps> = () => null;

/** Layout Flex 布局的 React 声明组件 */
export const FlexLayout = FlexLayoutComponent as LayoutEmbeddableComponent<FlexLayoutProps>;

FlexLayout.displayName = LayoutDisplayName.FlexLayout;
FlexLayout.isTier2Embeddable = true;
FlexLayout.inputEmbedAdapter = flexLayoutInputEmbedAdapter;
FlexLayout.createInputEmbedProps = createFlexLayoutInput;
