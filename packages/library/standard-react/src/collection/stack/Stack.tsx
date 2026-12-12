import type { ReactInputEmbedContext } from '@retikz/react';
import type { InputStack } from '@retikz/standard-vanilla/collection';
import { stackInputEmbedAdapter } from '@retikz/standard-vanilla/collection';
import type { IRStack, IRCell } from '@retikz/standard/collection';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';
import type { CellProps } from '../cell';
import { createLinearCellsInput } from '../cell';
import { StackItem } from './StackItem';

/**
 * 栈容器 `Stack` 的组件属性，用于配置栈底到栈顶的堆叠方向、三边开放边框、单元格默认样式及元素来源
 * @description 内容来源在 `data`、`items`、`skeleton` 与由 `StackItem` 组成的 `children` 四者间互斥；四者全部省略时生成空栈，且 `dataExpand` 仅在使用 `data` 入口时生效
 */
export type StackProps = Omit<IRStack, 'namespace' | 'type' | 'items' | 'data' | 'dataExpand' | 'skeleton'> &
  (
    | {
        skeleton?: never;
        /** 按栈底到栈顶顺序排列的 JSON 数据数组（最后一项位于开放栈顶），与 `items`、`skeleton`、`children` 互斥 */
        data: NonNullable<IRStack['data']>;
        items?: never;
        children?: never;
        /**
         * 仅在使用 `data` 入口时生效的嵌套 JSON 数据展开策略，设为 `true` 时展开全部非空嵌套对象与数组，设为 `false` 时渲染为纯文本，也可传入数组仅展开指定类型
         * @default true
         */
        dataExpand?: IRStack['dataExpand'];
      }
    | {
        skeleton?: never;
        data?: never;
        /** 按栈底到栈顶顺序提供的纯文本字符串或单元格配置列表（最后一项位于开放栈顶），与 `data`、`skeleton`、`children` 互斥 */
        items: Array<string | CellProps<IRCell['layout']>>;
        children?: never;
        dataExpand?: never;
      }
    | {
        data?: never;
        skeleton?: never;
        items?: never;
        /** 按栈底到栈顶顺序由 `StackItem` 组成的 JSX 栈元素声明，与 `data`、`items`、`skeleton` 互斥 */
        children?: ReactNode;
        dataExpand?: never;
      }
    | {
        /** 不含真实数据的栈示意骨架，支持按数量生成空白格或按文本生成符号占位格，与 `data`、`items`、`children` 互斥 */
        skeleton: NonNullable<IRStack['skeleton']>;
        data?: never;
        items?: never;
        children?: never;
        dataExpand?: never;
      }
  );

/**
 * 将 `Stack` 组件属性转换为 Vanilla `InputStack` 输入，透传 `skeleton` 与 `data` 入口，或收集 `items` 与 `StackItem` 子节点中的单元格内容
 * @param props 由 React 收集器提取的原始组件属性对象
 * @param context React 嵌入转换上下文
 * @returns 可交给 `stackInputEmbedAdapter` 下沉的 `InputStack` 输入对象
 * @throws {RetikzStandardError} JSX 中存在非 `StackItem` 子节点，或某个单元格未生成恰好一个图形节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
const createStackInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { data, items, children, skeleton, dataExpand, ...input } = props as StackProps;
  if (skeleton !== undefined) return { ...input, skeleton } satisfies InputStack;
  if (data !== undefined)
    return { ...input, data, ...(dataExpand === undefined ? {} : { dataExpand }) } satisfies InputStack;

  const collected = createLinearCellsInput(items, children, StackItem, 'Stack', context);
  const result: InputStack = {
    ...input,
    items: collected.cells,
  };

  return result;
};

const StackComponent: FC<StackProps> = () => null;

/**
 * 绘制按栈底到栈顶顺序堆叠的栈结构容器，支持通过 `items`、`data`、`skeleton` 属性或直属 `StackItem` 子组件声明栈元素
 * @description 使用 JSX 子节点入口时，直属子节点仅接受 `StackItem`（允许通过 `Fragment` 分组），最后一项位于开放栈顶端
 */
export const Stack = StackComponent as StandardEmbeddableComponent<StackProps>;
Stack.displayName = StandardDisplayName.Stack;
Stack.isTier2Embeddable = true;
Stack.inputEmbedAdapter = stackInputEmbedAdapter;
Stack.createInputEmbedProps = createStackInput;
