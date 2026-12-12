import { LayoutItemKind } from '@retikz/layout';
import type { FlexLayoutOptions } from '@retikz/layout-vanilla';
import { flexLayoutInputEmbedAdapter } from '@retikz/layout-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { FC, ReactNode } from 'react';

import type { LayoutEmbeddableComponent } from '../_shared';
import { createInputLayoutItems } from '../_shared';
import { LayoutDisplayName } from '../display-name';

/** `FlexLayout` 的组件属性，继承 `FlexLayoutOptions` 的容器尺寸、主轴方向、换行、间距、对齐与辅助参考线配置 */
export type FlexLayoutProps = Omit<FlexLayoutOptions, 'children'> &
  Readonly<{
    /** 可选的自定义来源元数据，由 React 收集器透传并在场景归一化时原样保留，不进入持久化 IR */
    authoring?: unknown;
    /**
     * 弹性布局的直属子元素，每项必须为 `FlexLayoutItem`（支持数组与 `Fragment`，自动忽略空值和布尔值）
     * @default []
     */
    children?: ReactNode;
  }>;

/**
 * 将 `FlexLayout` 的 React 属性转换为 `flexLayoutInputEmbedAdapter` 所需的 `FlexLayoutOptions`
 * @param props React 元素上的原始属性对象
 * @param context React 嵌入收集上下文，用于为子项内的匿名嵌入分配稳定标识前缀
 * @returns 剥离 `authoring` 并将 `children` 收集为弹性布局子项列表后的 `FlexLayoutOptions`
 */
const createFlexLayoutInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { authoring: _authoring, children, ...input } = props as FlexLayoutProps;
  void _authoring;
  const collected = createInputLayoutItems(children, LayoutItemKind.Flex, context);

  return { ...input, children: collected } satisfies FlexLayoutOptions;
};

const FlexLayoutComponent: FC<FlexLayoutProps> = () => null;

/**
 * 声明一维弹性布局容器的 React 组件，按主轴方向排列子项并支持换行、伸缩与对齐
 * @description 可直接放入 `@retikz/react` 的 `<Layout>` 或其他布局子项中；直属子元素须使用 `FlexLayoutItem` 包裹
 */
export const FlexLayout = FlexLayoutComponent as LayoutEmbeddableComponent<FlexLayoutProps>;

FlexLayout.displayName = LayoutDisplayName.FlexLayout;
FlexLayout.isTier2Embeddable = true;
FlexLayout.inputEmbedAdapter = flexLayoutInputEmbedAdapter;
FlexLayout.createInputEmbedProps = createFlexLayoutInput;
