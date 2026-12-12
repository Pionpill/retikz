import { LayoutItemKind } from '@retikz/layout';
import type { OverlayLayoutOptions } from '@retikz/layout-vanilla';
import { overlayLayoutInputEmbedAdapter } from '@retikz/layout-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import type { LayoutEmbeddableComponent } from '../_shared';
import { createInputLayoutItems } from '../_shared';
import { LayoutDisplayName } from '../display-name';

/** `OverlayLayout` 的组件属性，继承 `OverlayLayoutOptions` 的容器尺寸、默认对齐与辅助参考线配置 */
export type OverlayLayoutProps = Omit<OverlayLayoutOptions, 'children'> &
  Readonly<{
    /** 可选的自定义来源元数据，由 React 收集器透传并在场景归一化时原样保留，不进入持久化 IR */
    authoring?: unknown;
    /**
     * 叠放布局的直属子元素，每项必须为 `OverlayLayoutItem`（支持数组与 `Fragment`，自动忽略空值和布尔值）
     * @default []
     */
    children?: ReactNode;
  }>;

/**
 * 将 `OverlayLayout` 的 React 属性转换为 `overlayLayoutInputEmbedAdapter` 所需的 `OverlayLayoutOptions`
 * @param props React 元素上的原始属性对象
 * @param context React 嵌入收集上下文，用于为子项内的匿名嵌入分配稳定标识前缀
 * @returns 剥离 `authoring` 并将 `children` 收集为叠放布局子项列表后的 `OverlayLayoutOptions`
 */
const createOverlayLayoutInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { authoring: _authoring, children, ...input } = props as OverlayLayoutProps;
  void _authoring;
  const collected = createInputLayoutItems(children, LayoutItemKind.Overlay, context);

  return { ...input, children: collected } satisfies OverlayLayoutOptions;
};

const OverlayLayoutComponent: FC<OverlayLayoutProps> = () => null;

/**
 * 声明叠放布局容器的 React 组件，在同一内容区域内按对齐或局部坐标叠加排布多个子项
 * @description 可直接放入 `@retikz/react` 的 `<Layout>` 或其他布局子项中；直属子元素须使用 `OverlayLayoutItem` 包裹
 */
export const OverlayLayout = OverlayLayoutComponent as LayoutEmbeddableComponent<OverlayLayoutProps>;

OverlayLayout.displayName = LayoutDisplayName.OverlayLayout;
OverlayLayout.isTier2Embeddable = true;
OverlayLayout.inputEmbedAdapter = overlayLayoutInputEmbedAdapter;
OverlayLayout.createInputEmbedProps = createOverlayLayoutInput;
