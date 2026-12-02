import type { InputOverlayLayoutConfig } from '@retikz/layout';
import { LayoutItemKind } from '@retikz/layout';
import type { OverlayLayoutOptions } from '@retikz/layout-vanilla';
import { overlayLayoutInputEmbedAdapter } from '@retikz/layout-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import { LayoutDisplayName } from '../display-name';
import type { LayoutEmbeddableComponent } from '../shared';
import { createInputLayoutItems } from '../shared';

/** Overlay 布局的 React 属性 */
export type OverlayLayoutProps = Omit<InputOverlayLayoutConfig, 'children'> &
  Readonly<{
    /** 归一化时保留的不透明声明数据 */
    authoring?: unknown;
    /** 必须由 Overlay 类型布局项目组成的子元素；省略时容器为空
     * @default []
     */
    children?: ReactNode;
  }>;

/** 将 React OverlayLayoutItem children 组装为 Vanilla OverlayLayout 输入 */
const createOverlayLayoutInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { authoring: _authoring, children, ...input } = props as OverlayLayoutProps;
  void _authoring;
  const collected = createInputLayoutItems(children, LayoutItemKind.Overlay, context);

  return { ...input, children: collected } satisfies OverlayLayoutOptions;
};

const OverlayLayoutComponent: FC<OverlayLayoutProps> = () => null;

/** Layout Overlay 布局的 React 声明组件 */
export const OverlayLayout = OverlayLayoutComponent as LayoutEmbeddableComponent<OverlayLayoutProps>;

OverlayLayout.displayName = LayoutDisplayName.OverlayLayout;
OverlayLayout.isTier2Embeddable = true;
OverlayLayout.inputEmbedAdapter = overlayLayoutInputEmbedAdapter;
OverlayLayout.createInputEmbedProps = createOverlayLayoutInput;
