import type { LayoutItemKind } from '@retikz/layout';
import { RetikzLayoutError, RetikzLayoutErrorCode } from '@retikz/layout';
import type { InputFlexLayoutItem, InputGridLayoutItem, InputOverlayLayoutItem } from '@retikz/layout-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import { convertReactToInputScene } from '@retikz/react';
import type { InputChild } from '@retikz/vanilla';
import type { ReactElement, ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import type { FlexLayoutItemProps, GridLayoutItemProps, OverlayLayoutItemProps } from '../layout-item';
import { FlexLayoutItem, GridLayoutItem, OverlayLayoutItem } from '../layout-item';

type LayoutItemAuthoringProps = FlexLayoutItemProps | GridLayoutItemProps | OverlayLayoutItemProps;

/** 各类布局容器与其直属子项 React 组件的映射表 */
const layoutItemComponents = { flex: FlexLayoutItem, grid: GridLayoutItem, overlay: OverlayLayoutItem };

type LayoutItemInputByKind = Readonly<{
  flex: InputFlexLayoutItem;
  grid: InputGridLayoutItem;
  overlay: InputOverlayLayoutItem;
}>;

/**
 * 收集并校验布局容器的直属 React 子项，组装为对应 Vanilla 布局适配器所需的输入数组
 * @description 会自动展平 `Fragment` 和数组并跳过空值与布尔值；其余直属子元素必须是与 `expectedKind` 匹配的布局子项组件，
 * 且每个子项的 `children` 或 `ir` 最终必须对应恰好一个可绘制输入节点
 * @template TKind 布局容器类型，决定要求匹配的子项组件及返回数组的元素类型
 * @param children 传给布局容器的 React `children`
 * @param expectedKind 当前布局容器期望的子项类型（`'flex'`、`'grid'` 或 `'overlay'`）
 * @param context React 嵌入收集上下文，用于为子项内匿名嵌入组件生成稳定的标识前缀
 * @returns 与 `expectedKind` 对应的 Vanilla 布局子项输入数组，保持原声明顺序
 * @throws {RetikzLayoutError} 直属子元素不是对应的布局子项组件，或子项内容未解析出恰好一个可绘制节点时抛出
 */
export const createInputLayoutItems = <TKind extends LayoutItemKind>(
  children: ReactNode,
  expectedKind: TKind,
  context: ReactInputEmbedContext,
): Array<LayoutItemInputByKind[TKind]> => {
  // 展平 Fragment 与数组并忽略空值和布尔值，保留需由容器逐项校验的直属子节点
  const flattenLayoutChildren = (childNodes: ReactNode): Array<ReactNode> => {
    const flattened: Array<ReactNode> = [];
    Children.forEach(childNodes, child => {
      if (child === null || child === undefined || typeof child === 'boolean') return;
      if (isValidElement(child) && child.type === Fragment) {
        flattenLayoutChildren((child as ReactElement<{ children?: ReactNode }>).props.children).forEach(value =>
          flattened.push(value),
        );
        return;
      }

      flattened.push(child);
    });

    return flattened;
  };

  // 解析单个布局子项的绘制内容：优先使用现成的 ir，否则将 JSX 子树转换为恰好一个 Vanilla 输入节点
  const resolveLayoutItemChild = (props: LayoutItemAuthoringProps, embedIdPrefix: string): InputChild => {
    if (props.ir !== undefined) return props.ir;

    const input = convertReactToInputScene(props.children, { embedIdPrefix });
    const normalizedChildren = input.children;
    if (normalizedChildren.length !== 1) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.AuthoringInvalid,
        message: 'Layout item must contain exactly one authoring child',
        details: { childCount: normalizedChildren.length },
      });
    }

    return normalizedChildren[0];
  };

  const items = flattenLayoutChildren(children).map((child, index) => {
    const expectedComponent = layoutItemComponents[expectedKind];
    if (!isValidElement(child) || child.type !== expectedComponent) {
      throw new RetikzLayoutError({
        code: RetikzLayoutErrorCode.AuthoringInvalid,
        message: `Layout container expects ${expectedComponent.displayName} as a direct child`,
        details: { expectedKind, expectedComponent: expectedComponent.displayName, index },
      });
    }

    const props = (child as ReactElement<LayoutItemAuthoringProps>).props;
    const { children: itemChildren, ir, itemKey, ...item } = props;
    void itemChildren;
    void ir;
    const childInput = resolveLayoutItemChild(props, `${context.id}:items:${index}`);

    return {
      ...item,
      kind: expectedKind,
      ...(itemKey === undefined ? {} : { key: itemKey }),
      child: childInput,
    } as LayoutItemInputByKind[TKind];
  });

  return items;
};
