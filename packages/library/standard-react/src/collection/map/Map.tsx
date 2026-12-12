import type { ReactInputEmbedContext } from '@retikz/react';
import type { InputMap } from '@retikz/standard-vanilla/collection';
import { mapInputEmbedAdapter } from '@retikz/standard-vanilla/collection';
import type { IRMap } from '@retikz/standard/collection';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';
import type { CellProps } from '../cell';
import { createCellsInput } from '../cell';
import { collectMapEntries } from './convert-children';

/**
 * 两列键值映射容器 `Map` 的组件属性，用于配置键值单元格样式、排布间距及条目来源
 * @description 内容来源在 `data`、`entries`、`skeleton` 与由 `MapEntry` 组成的 `children` 四者间互斥；四者全部省略时生成空映射，且 `dataExpand` 仅在使用 `data` 入口时生效。键列与值列的默认样式覆盖统一通过 `defaultCell.key` 与 `defaultCell.value` 配置
 */
export type MapProps = Omit<IRMap, 'namespace' | 'type' | 'entries' | 'data' | 'dataExpand' | 'skeleton'> &
  (
    | {
        skeleton?: never;
        /** 按自有可枚举键顺序递归展开的 JSON 对象数据源，与 `entries`、`skeleton`、`children` 互斥 */
        data: NonNullable<IRMap['data']>;
        entries?: never;
        children?: never;
        /**
         * 仅在使用 `data` 入口时生效的嵌套 JSON 数据展开策略，设为 `true` 时展开全部非空嵌套对象与数组，设为 `false` 时渲染为纯文本，也可传入数组仅展开指定类型
         * @default true
         */
        dataExpand?: IRMap['dataExpand'];
      }
    | {
        skeleton?: never;
        data?: never;
        /** 显式声明的有序键值对列表，与 `data`、`skeleton`、`children` 互斥；键与值均支持纯文本字符串或单元格配置对象，且允许不同条目使用相同的展示键 */
        entries: Array<{
          /** 当前条目的键侧纯文本或单元格配置 */
          key: string | CellProps;
          /** 当前条目的值侧纯文本或单元格配置 */
          value: string | CellProps;
        }>;
        children?: never;
        dataExpand?: never;
      }
    | {
        data?: never;
        skeleton?: never;
        entries?: never;
        /** 由 `MapEntry` 及其内部 `MapKey`、`MapValue` 组成的 JSX 映射条目，与 `data`、`entries`、`skeleton` 互斥 */
        children?: ReactNode;
        dataExpand?: never;
      }
    | {
        /** 不含真实数据的映射示意骨架，按顺序声明键侧标签并保留空值单元格，与 `data`、`entries`、`children` 互斥 */
        skeleton: NonNullable<IRMap['skeleton']>;
        data?: never;
        entries?: never;
        children?: never;
        dataExpand?: never;
      }
  );

/**
 * 将 `Map` 组件属性转换为 Vanilla `InputMap` 输入，透传 `skeleton` 与 `data` 入口，或从 `entries` 与 `MapEntry` 子节点中收集键值单元格内容
 * @description 通过 `entries` 传入的纯字符串键或值会保持字符串简写形式，其余单元格则会完成图形子节点转换
 * @param props 由 React 收集器提取的原始组件属性对象
 * @param context React 嵌入转换上下文
 * @returns 可交给 `mapInputEmbedAdapter` 下沉的 `InputMap` 输入对象
 * @throws {RetikzStandardError} JSX 条目结构非法，或某个单元格未生成恰好一个图形节点时抛出 `RetikzStandardErrorCode.AuthoringInvalid`
 */
const createMapInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { data, entries: dataEntries, children, skeleton, dataExpand, ...input } = props as MapProps;
  if (skeleton !== undefined) return { ...input, skeleton } satisfies InputMap;
  if (data !== undefined)
    return { ...input, data, ...(dataExpand === undefined ? {} : { dataExpand }) } satisfies InputMap;

  const entries = dataEntries ?? collectMapEntries(children);
  const collected = createCellsInput(
    entries.flatMap(entry =>
      [entry.key, entry.value].map(cell => (typeof cell === 'string' ? { content: cell } : cell)),
    ),
    context,
  );
  const result: InputMap = {
    ...input,
    entries: entries.map((_, index) => ({
      key: typeof entries[index].key === 'string' ? entries[index].key : collected.cells[index * 2],
      value: typeof entries[index].value === 'string' ? entries[index].value : collected.cells[index * 2 + 1],
    })),
  };

  return result;
};

const MapComponent: FC<MapProps> = () => null;

/**
 * 绘制两列有序键值对映射结构容器，支持通过 `entries`、`data`、`skeleton` 属性或直属 `MapEntry` 子组件声明映射条目
 * @description 使用 JSX 子节点入口时，直属子节点仅接受 `MapEntry`，且每条 `MapEntry` 内必须恰好包含一个 `MapKey` 和一个 `MapValue`
 */
export const Map = MapComponent as StandardEmbeddableComponent<MapProps>;
Map.displayName = StandardDisplayName.Map;
Map.isTier2Embeddable = true;
Map.inputEmbedAdapter = mapInputEmbedAdapter;
Map.createInputEmbedProps = createMapInput;
