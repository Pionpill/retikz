import type { ReactInputEmbedContext } from '@retikz/react';
import type { InputQueue } from '@retikz/standard-vanilla/collection';
import { queueInputEmbedAdapter } from '@retikz/standard-vanilla/collection';
import type { IRQueue, IRCell } from '@retikz/standard/collection';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';
import type { CellProps } from '../cell';
import { createLinearCellsInput } from '../cell';
import { QueueItem } from './QueueItem';

/**
 * 队列容器 `Queue` 的组件属性，用于配置队首到队尾的排布方向、两端开放边框、单元格默认样式及元素来源
 * @description 内容来源在 `data`、`items`、`skeleton` 与由 `QueueItem` 组成的 `children` 四者间互斥；四者全部省略时生成空队列，且 `dataExpand` 仅在使用 `data` 入口时生效
 */
export type QueueProps = Omit<IRQueue, 'namespace' | 'type' | 'items' | 'data' | 'dataExpand' | 'skeleton'> &
  (
    | {
        skeleton?: never;
        /** 按队首到队尾顺序排列的 JSON 数据数组，与 `items`、`skeleton`、`children` 互斥 */
        data: NonNullable<IRQueue['data']>;
        items?: never;
        children?: never;
        /**
         * 仅在使用 `data` 入口时生效的嵌套 JSON 数据展开策略，设为 `true` 时展开全部非空嵌套对象与数组，设为 `false` 时渲染为纯文本，也可传入数组仅展开指定类型
         * @default true
         */
        dataExpand?: IRQueue['dataExpand'];
      }
    | {
        skeleton?: never;
        data?: never;
        /** 按队首到队尾顺序提供的纯文本字符串或单元格配置列表，与 `data`、`skeleton`、`children` 互斥 */
        items: Array<string | CellProps<IRCell['layout']>>;
        children?: never;
        dataExpand?: never;
      }
    | {
        data?: never;
        skeleton?: never;
        items?: never;
        /** 按队首到队尾顺序由 `QueueItem` 组成的 JSX 队列元素声明，与 `data`、`items`、`skeleton` 互斥 */
        children?: ReactNode;
        dataExpand?: never;
      }
    | {
        /** 不含真实数据的队列示意骨架，支持按数量生成空白格或按文本生成符号占位格，与 `data`、`items`、`children` 互斥 */
        skeleton: NonNullable<IRQueue['skeleton']>;
        data?: never;
        items?: never;
        children?: never;
        dataExpand?: never;
      }
  );

/**
 * 将 `Queue` 组件属性转换为 Vanilla `InputQueue` 输入，透传 `skeleton` 与 `data` 入口，或收集 `items` 与 `QueueItem` 子节点中的单元格内容
 * @param props 由 React 收集器提取的原始组件属性对象
 * @param context React 嵌入转换上下文
 * @returns 可交给 `queueInputEmbedAdapter` 下沉的 `InputQueue` 输入对象
 * @throws {RetikzStandardError} JSX 中存在非 `QueueItem` 子节点，或某个单元格未生成恰好一个图形节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
const createQueueInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { data, items, children, skeleton, dataExpand, ...input } = props as QueueProps;
  if (skeleton !== undefined) return { ...input, skeleton } satisfies InputQueue;
  if (data !== undefined)
    return { ...input, data, ...(dataExpand === undefined ? {} : { dataExpand }) } satisfies InputQueue;

  const collected = createLinearCellsInput(items, children, QueueItem, 'Queue', context);
  const result: InputQueue = {
    ...input,
    items: collected.cells,
  };

  return result;
};

const QueueComponent: FC<QueueProps> = () => null;

/**
 * 绘制按队首到队尾顺序排列的队列结构容器，支持通过 `items`、`data`、`skeleton` 属性或直属 `QueueItem` 子组件声明队列元素
 * @description 使用 JSX 子节点入口时，直属子节点仅接受 `QueueItem`（允许通过 `Fragment` 分组）
 */
export const Queue = QueueComponent as StandardEmbeddableComponent<QueueProps>;
Queue.displayName = StandardDisplayName.Queue;
Queue.isTier2Embeddable = true;
Queue.inputEmbedAdapter = queueInputEmbedAdapter;
Queue.createInputEmbedProps = createQueueInput;
