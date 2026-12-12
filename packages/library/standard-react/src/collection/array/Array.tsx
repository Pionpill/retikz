import type { ReactInputEmbedContext } from '@retikz/react';
import type { InputArray } from '@retikz/standard-vanilla/collection';
import { arrayInputEmbedAdapter } from '@retikz/standard-vanilla/collection';
import type { IRArrayCell } from '@retikz/standard/collection';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';
import type { CellProps } from '../cell';
import { createLinearCellsInput } from '../cell';
import { ArrayItem } from './ArrayItem';

type ReactArrayInput<TInput> = TInput extends { items: Array<unknown> }
  ? Omit<TInput, 'items'> &
      (
        | { items: Array<string | CellProps<IRArrayCell['layout']>>; children?: never }
        | { items?: never; children?: ReactNode }
      )
  : TInput & { children?: never };

/**
 * 一维连续数组容器 `Array` 的组件属性，用于配置单元格默认样式、排列方向、外置索引带及内容数据源
 * @description 内容来源在 `items`、`data`、`skeleton` 与由 `ArrayItem` 组成的 `children` 四者间互斥；四者全部省略时生成空数组，且 `dataExpand` 仅在使用 `data` 入口时生效
 */
export type ArrayProps = ReactArrayInput<InputArray>;

/**
 * 将 `Array` 组件属性转换为 Vanilla `InputArray` 输入，透传 `skeleton` 与 `data` 入口，或收集 `items` 与 `ArrayItem` 子节点中的单元格内容
 * @param props 由 React 收集器提取的原始组件属性对象
 * @param context React 嵌入转换上下文
 * @returns 可交给 `arrayInputEmbedAdapter` 下沉的 `InputArray` 输入对象
 * @throws {RetikzStandardError} JSX 中存在非 `ArrayItem` 子节点，或某个单元格未生成恰好一个图形节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
const createArrayInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const authored = props as ArrayProps;
  if (authored.skeleton !== undefined || authored.data !== undefined) return authored satisfies InputArray;
  const { items, children, ...input } = authored;
  const collected = createLinearCellsInput(items, children, ArrayItem, 'Array', context);
  const result: InputArray = {
    ...input,
    items: collected.cells,
  };

  return result;
};

const ArrayComponent: FC<ArrayProps> = () => null;

/**
 * 绘制一维连续单元格数组结构容器，支持通过 `items`、`data`、`skeleton` 属性或直属 `ArrayItem` 子组件声明内容
 * @description 使用 JSX 子节点入口时，直属子节点仅接受 `ArrayItem`（允许通过 `Fragment` 分组）；需要在单格内绘制自定义图形时，在 `ArrayItem` 内传入单个可绘制子元素
 */
export const Array = ArrayComponent as StandardEmbeddableComponent<ArrayProps>;
Array.displayName = StandardDisplayName.Array;
Array.isTier2Embeddable = true;
Array.inputEmbedAdapter = arrayInputEmbedAdapter;
Array.createInputEmbedProps = createArrayInput;
