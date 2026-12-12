import { LayoutItemKind } from '@retikz/layout';
import type { GridLayoutOptions } from '@retikz/layout-vanilla';
import { gridLayoutInputEmbedAdapter } from '@retikz/layout-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import type { LayoutEmbeddableComponent } from '../_shared';
import { createInputLayoutItems } from '../_shared';
import { LayoutDisplayName } from '../display-name';

/** `GridLayout` 的组件属性，继承 `GridLayoutOptions` 的容器尺寸、行列轨道、自动放置、重叠策略、间距、对齐与辅助参考线配置 */
export type GridLayoutProps = Omit<GridLayoutOptions, 'children'> &
  Readonly<{
    /** 可选的自定义来源元数据，由 React 收集器透传并在场景归一化时原样保留，不进入持久化 IR */
    authoring?: unknown;
    /**
     * 网格布局的直属子元素，每项必须为 `GridLayoutItem`（支持数组与 `Fragment`，自动忽略空值和布尔值）
     * @default []
     */
    children?: ReactNode;
  }>;

/**
 * 将 `GridLayout` 的 React 属性转换为 `gridLayoutInputEmbedAdapter` 所需的 `GridLayoutOptions`
 * @param props React 元素上的原始属性对象
 * @param context React 嵌入收集上下文，用于为子项内的匿名嵌入分配稳定标识前缀
 * @returns 剥离 `authoring` 并将 `children` 收集为网格布局子项列表后的 `GridLayoutOptions`
 */
const createGridLayoutInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { authoring: _authoring, children, ...input } = props as GridLayoutProps;
  void _authoring;
  const collected = createInputLayoutItems(children, LayoutItemKind.Grid, context);

  return { ...input, children: collected } satisfies GridLayoutOptions;
};

const GridLayoutComponent: FC<GridLayoutProps> = () => null;

/**
 * 声明二维网格布局容器的 React 组件，按行列轨道排布子项并支持跨行跨列与自动放置
 * @description 可直接放入 `@retikz/react` 的 `<Layout>` 或其他布局子项中；直属子元素须使用 `GridLayoutItem` 包裹
 */
export const GridLayout = GridLayoutComponent as LayoutEmbeddableComponent<GridLayoutProps>;

GridLayout.displayName = LayoutDisplayName.GridLayout;
GridLayout.isTier2Embeddable = true;
GridLayout.inputEmbedAdapter = gridLayoutInputEmbedAdapter;
GridLayout.createInputEmbedProps = createGridLayoutInput;
