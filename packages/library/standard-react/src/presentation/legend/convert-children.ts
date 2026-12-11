import type { ReactInputEmbedContext } from '@retikz/react';
import { convertReactToInputScene } from '@retikz/react';
import type { InputLegend } from '@retikz/standard-vanilla/presentation';
import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import type { ReactElement, ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import type { LegendItemProps, LegendRampProps, LegendTickProps, LegendTitleProps } from './LegendMarkers';
import { LegendItem, LegendRamp, LegendTick, LegendTitle } from './LegendMarkers';

type LegendChild = NonNullable<InputLegend['title']>;

type LegendItemsChildren = Readonly<{
  title?: LegendChild;
  items: Array<Readonly<{ key: string; sample: LegendChild; label?: LegendChild }>>;
}>;

type LegendRampChildren = Readonly<{
  title?: LegendChild;
  sample: LegendChild;
  ticks: Array<Readonly<{ key: string; offset: number; label?: LegendChild }>>;
}>;

/**
 * 递归展开数组与 React `Fragment`，同时忽略 `null`、`undefined` 与布尔占位节点
 *
 * @param children 待展开的 React 子节点
 * @returns 扁平化后的有效子节点数组
 */
const flattenLegendNodes = (children: ReactNode): Array<ReactNode> => {
  const flattened: Array<ReactNode> = [];
  Children.forEach(children, child => {
    if (child === null || child === undefined || typeof child === 'boolean') return;
    if (isValidElement(child) && child.type === Fragment) {
      flattened.push(...flattenLegendNodes((child as ReactElement<{ children?: ReactNode }>).props.children));
      return;
    }

    flattened.push(child);
  });

  return flattened;
};

/**
 * 判断节点是否为可由 `@retikz/react` 收集的函数组件 React 元素
 *
 * @param node 待判断的 React 节点
 * @returns 若为函数组件类型的有效 React 元素则返回 `true`
 */
const isConvertibleElement = (node: ReactNode): node is ReactElement =>
  isValidElement(node) && typeof node.type === 'function';

/**
 * 收集必填插槽中的单个 React 绘图元素并转换为标准图例子节点
 *
 * @param children 插槽内传入的 React 子节点
 * @param label 插槽可读名称，用于在报错信息中标明出错位置
 * @param embedIdPrefix 为嵌套嵌入节点生成的标识前缀
 * @returns 转换后的唯一图例子节点
 * @throws `RetikzStandardError` 当插槽为空、包含多个元素或转换结果不为单个绘图子节点时抛出
 */
const collectRequiredSlot = (children: ReactNode, label: string, embedIdPrefix: string): LegendChild => {
  const nodes = flattenLegendNodes(children);
  if (nodes.length !== 1 || !isConvertibleElement(nodes[0])) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: `${label} must contain exactly one convertible React element.`,
      details: { count: nodes.length, label },
    });
  }

  const input = convertReactToInputScene(nodes[0], { embedIdPrefix });
  const childrenInput = input.children;
  if (childrenInput.length !== 1) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: `${label} must contain exactly one authoring child.`,
      details: { count: childrenInput.length, label },
    });
  }

  return childrenInput[0];
};

/**
 * 收集可选插槽中的零个或一个 React 绘图元素并转换为标准图例子节点
 *
 * @param children 插槽内传入的 React 子节点
 * @param label 插槽可读名称，用于在报错信息中标明出错位置
 * @param embedIdPrefix 为嵌套嵌入节点生成的标识前缀
 * @returns 转换后的单个图例子节点；插槽为空时返回 `undefined`
 * @throws `RetikzStandardError` 当插槽包含不可转换节点、多个元素或转换结果不为单个绘图子节点时抛出
 */
const collectOptionalSlot = (children: ReactNode, label: string, embedIdPrefix: string): LegendChild | undefined => {
  const nodes = flattenLegendNodes(children);
  if (nodes.length === 0) return undefined;
  if (nodes.length !== 1 || !isConvertibleElement(nodes[0])) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: `${label} must contain at most one convertible React element.`,
      details: { count: nodes.length, label },
    });
  }

  const input = convertReactToInputScene(nodes[0], { embedIdPrefix });
  const childrenInput = input.children;
  if (childrenInput.length !== 1) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: `${label} must contain at most one authoring child.`,
      details: { count: childrenInput.length, label },
    });
  }

  return childrenInput[0];
};

/**
 * 解析离散条目形态 `Legend` 的直接子元素，提取可选标题与按声明顺序排列的离散条目列表
 *
 * @param children 传入 `Legend` 的 React 子元素，支持用 `Fragment` 分组
 * @param context 当前图例的场景收集上下文，用于生成稳定的嵌套标识前缀
 * @returns 包含可选 `title` 与 `items` 列表的标准化子元素集合
 * @throws `RetikzStandardError` 当出现多个 `LegendTitle`、不支持的子元素类型或子插槽数量不合法时抛出
 */
export const convertLegendItemsChildren = (
  children: ReactNode,
  context: ReactInputEmbedContext,
): LegendItemsChildren => {
  let title: LegendChild | undefined;
  const items: LegendItemsChildren['items'] = [];

  for (const [index, child] of flattenLegendNodes(children).entries()) {
    if (isValidElement<LegendTitleProps>(child) && child.type === LegendTitle) {
      if (title !== undefined) {
        throw new RetikzStandardError({
          code: RetikzStandardErrorCode.AuthoringInvalid,
          message: 'Legend accepts at most one LegendTitle.',
          details: { form: 'items', marker: 'LegendTitle' },
        });
      }

      const slot = collectRequiredSlot(child.props.children, 'LegendTitle', `${context.id}:title`);
      title = slot;

      continue;
    }

    if (isValidElement<LegendItemProps>(child) && child.type === LegendItem) {
      const sample = collectRequiredSlot(
        child.props.sample,
        'LegendItem sample',
        `${context.id}:items:${index}:sample`,
      );
      const label = collectOptionalSlot(child.props.children, 'LegendItem label', `${context.id}:items:${index}:label`);

      items.push({
        key: child.props.itemKey,
        sample,
        ...(label === undefined ? {} : { label }),
      });
      continue;
    }

    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Items Legend accepts only LegendTitle and LegendItem as direct children.',
      details: { form: 'items' },
    });
  }

  return { ...(title === undefined ? {} : { title }), items };
};

/**
 * 解析连续色带形态 `Legend` 的直接子元素，提取可选标题、唯一连续样本与按声明顺序排列的刻度列表
 *
 * @param children 传入 `Legend` 的 React 子元素，支持用 `Fragment` 分组
 * @param context 当前图例的场景收集上下文，用于生成稳定的嵌套标识前缀
 * @returns 包含可选 `title`、必填 `sample` 与 `ticks` 列表的标准化子元素集合
 * @throws `RetikzStandardError` 当缺少或重复声明 `LegendRamp`、重复声明 `LegendTitle`、出现不支持的子元素或子插槽数量不合法时抛出
 */
export const convertLegendRampChildren = (children: ReactNode, context: ReactInputEmbedContext): LegendRampChildren => {
  let title: LegendChild | undefined;
  let sample: LegendChild | undefined;
  const ticks: LegendRampChildren['ticks'] = [];

  for (const [index, child] of flattenLegendNodes(children).entries()) {
    if (isValidElement<LegendTitleProps>(child) && child.type === LegendTitle) {
      if (title !== undefined) {
        throw new RetikzStandardError({
          code: RetikzStandardErrorCode.AuthoringInvalid,
          message: 'Legend accepts at most one LegendTitle.',
          details: { form: 'ramp', marker: 'LegendTitle' },
        });
      }

      const slot = collectRequiredSlot(child.props.children, 'LegendTitle', `${context.id}:title`);
      title = slot;

      continue;
    }

    if (isValidElement<LegendRampProps>(child) && child.type === LegendRamp) {
      if (sample !== undefined) {
        throw new RetikzStandardError({
          code: RetikzStandardErrorCode.AuthoringInvalid,
          message: 'Ramp Legend requires exactly one LegendRamp.',
          details: { form: 'ramp', marker: 'LegendRamp' },
        });
      }

      const slot = collectRequiredSlot(child.props.children, 'LegendRamp', `${context.id}:ramp`);
      sample = slot;

      continue;
    }

    if (isValidElement<LegendTickProps>(child) && child.type === LegendTick) {
      const label = collectOptionalSlot(child.props.children, 'LegendTick label', `${context.id}:ticks:${index}:label`);

      ticks.push({
        key: child.props.tickKey,
        offset: child.props.offset,
        ...(label === undefined ? {} : { label }),
      });
      continue;
    }

    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Ramp Legend accepts only LegendTitle, LegendRamp, and LegendTick as direct children.',
      details: { form: 'ramp' },
    });
  }

  if (sample === undefined) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Ramp Legend requires exactly one LegendRamp.',
      details: { form: 'ramp', marker: 'LegendRamp' },
    });
  }

  return { ...(title === undefined ? {} : { title }), sample, ticks };
};
