import type { ReactInputEmbedContext } from '@retikz/react';
import type { InputChain, InputChainItem } from '@retikz/standard-vanilla/collection';
import { chainInputEmbedAdapter } from '@retikz/standard-vanilla/collection';
import type { FC, ReactNode, ReactElement } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';
import { collectCellMarkers, createCellsInput, markerCell, invalidCellAuthoring } from '../cell';
import type { DrawableCell } from '../cell';
import { ChainBranch } from './ChainBranch';
import { ChainCell } from './ChainCell';
import type { ChainCellProps } from './ChainCell';
import { ChainParallel } from './ChainParallel';
import type { ChainParallelProps } from './ChainParallel';

/**
 * 通过 `Chain` 的 `items` 属性声明单个链式单元或并行块时使用的递归输入项
 * @description 支持纯文本字符串简写、带局部配置的文本单元格（`kind: 'cell'`），以及包含多条有序分支的并行块（`kind: 'parallel'`）；单元格内需要绘制自定义图形时，改用 `children` 搭配 `ChainCell` 声明
 */
export type ChainItemProps =
  | string
  | (Omit<Extract<InputChainItem, { kind: 'cell' }>, 'content'> & {
      /** 单元格内显示的纯文本内容，省略时生成空单元格 */
      content?: string;
    })
  | (Omit<Extract<InputChainItem, { kind: 'parallel' }>, 'branches'> & {
      /** 并行块中按顺序排列的分支列表，至少包含两条非空支路，每条支路递归包含串行项或嵌套并行块 */
      branches: Array<{
        /** 当前分支内按连接顺序排列的链式项列表 */
        items: Array<ChainItemProps>;
      }>;
    });

/**
 * 串并联链式容器 `Chain` 的组件属性，用于配置单元格样式、默认连线、布局方向及链式结构来源
 * @description 内容来源在 `items`、`data`、`skeleton` 与由 `ChainCell`、`ChainParallel`、`ChainBranch` 组成的 `children` 四者间互斥；四者全部省略时生成空链，且 `dataExpand` 仅在使用 `data` 入口时生效
 */
export type ChainProps = Omit<InputChain, 'items' | 'data' | 'skeleton' | 'dataExpand'> &
  (
    | {
        /** 显式声明的串行单元与嵌套并行分支列表，与 `data`、`skeleton`、`children` 互斥 */
        items: Array<ChainItemProps>;
        data?: never;
        skeleton?: never;
        children?: never;
        dataExpand?: never;
      }
    | {
        /** 用于依次展开为线性单元格的 JSON 数据数组，与 `items`、`skeleton`、`children` 互斥 */
        data: NonNullable<InputChain['data']>;
        items?: never;
        skeleton?: never;
        children?: never;
        /**
         * 仅在使用 `data` 入口时生效的嵌套 JSON 数据展开策略，设为 `true` 时展开全部非空嵌套对象与数组，设为 `false` 时渲染为纯文本，也可传入数组仅展开指定类型
         * @default true
         */
        dataExpand?: InputChain['dataExpand'];
      }
    | {
        /** 不含真实数据的链式示意骨架，支持指定空格数量、文本标签序列或递归并行分支结构，与 `items`、`data`、`children` 互斥 */
        skeleton: NonNullable<InputChain['skeleton']>;
        items?: never;
        data?: never;
        children?: never;
        dataExpand?: never;
      }
    | {
        /** 由 `ChainCell`、`ChainParallel` 与 `ChainBranch` 组成的 JSX 链式结构，与 `items`、`data`、`skeleton` 互斥 */
        children?: ReactNode;
        items?: never;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
  );

/**
 * 将 `Chain` 组件属性转换为 Vanilla `InputChain` 输入
 * @description `skeleton`、`data` 与 `items` 入口直接透传；使用 JSX `children` 入口时，先递归解析 `ChainCell`、`ChainParallel` 与 `ChainBranch` 结构并扁平收集所有单元格，统一完成图形子节点转换后再按原顺序回填到各串行与并行分支中，确保每个单元格获得唯一的嵌入索引
 * @param props 由 React 收集器提取的原始组件属性对象
 * @param context React 嵌入转换上下文
 * @returns 可交给 `chainInputEmbedAdapter` 下沉的 `InputChain` 输入对象
 * @throws {RetikzStandardError} JSX 中出现非法子节点，或某个单元格未生成恰好一个图形节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
const createChainInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { children, items, data, skeleton, dataExpand, ...rest } = props as ChainProps;
  if (skeleton !== undefined) return { ...rest, skeleton } satisfies InputChain;
  if (data !== undefined)
    return { ...rest, data, ...(dataExpand === undefined ? {} : { dataExpand }) } satisfies InputChain;
  if (items !== undefined) return { ...rest, items } satisfies InputChain;

  const input = rest;
  const cells: Array<DrawableCell> = [];

  const collect = (nodes: ReactNode): Array<InputChainItem> => {
    const result: Array<InputChainItem> = [];
    Children.forEach(nodes, child => {
      if (child === null || child === undefined || typeof child === 'boolean') return;
      if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
        result.push(...collect(child.props.children));
        return;
      }

      if (isValidElement(child) && child.type === ChainCell) {
        cells.push(markerCell((child as ReactElement<ChainCellProps>).props));
        result.push({ kind: 'cell' });
        return;
      }

      if (isValidElement(child) && child.type === ChainParallel) {
        const { children: branchNodes, ...block } = (child as ReactElement<ChainParallelProps>).props;
        result.push({
          kind: 'parallel',
          ...block,
          branches: collectCellMarkers(branchNodes, ChainBranch, 'ChainParallel').map(branch => ({
            items: collect(branch.children),
          })),
        });

        return;
      }

      invalidCellAuthoring('Chain and ChainBranch accept only ChainCell or ChainParallel.');
    });

    return result;
  };

  const structure = collect(children);
  const collected = createCellsInput(cells, context);
  let cursor = 0;
  const populate = (sequence: Array<InputChainItem>): Array<InputChainItem> =>
    sequence.map(item =>
      typeof item === 'string'
        ? item
        : item.kind === 'cell'
          ? { kind: 'cell', ...collected.cells[cursor++] }
          : { ...item, branches: item.branches.map(branch => ({ items: populate(branch.items) })) },
    );

  return { ...input, items: populate(structure) } satisfies InputChain;
};

const ChainComponent: FC<ChainProps> = () => null;

/**
 * 绘制支持串行连接与并行分叉汇合的链式结构容器，可通过 `items`、`data`、`skeleton` 属性或 JSX 子组件声明结构
 * @description 使用 JSX 子节点入口时，直属子节点仅接受 `ChainCell` 与 `ChainParallel`（允许通过 `Fragment` 分组），并行块内部由 `ChainBranch` 划分各条有序支路；每个并行块前后都必须紧邻单元格
 */
export const Chain = ChainComponent as StandardEmbeddableComponent<ChainProps>;
Chain.displayName = StandardDisplayName.Chain;
Chain.isTier2Embeddable = true;
Chain.inputEmbedAdapter = chainInputEmbedAdapter;
Chain.createInputEmbedProps = createChainInput;
