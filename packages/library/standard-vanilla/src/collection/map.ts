import { pathClipProvider } from '@retikz/extension';
import type { IRMap } from '@retikz/standard/collection';
import { createMap, mapProvider } from '@retikz/standard/collection';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { standardMapEmbedKind } from '../constants';
import type { InputCell } from './cell';
import { dataCellDependencies, createCellCollector } from './cell';

/**
 * 键值表（Map）组件的 Vanilla 输入类型，沿用 `IRMap` 的全部配置并省略由适配器补齐的 `namespace` 与 `type`
 * @description 键列与值列的统一单元格覆盖配置位于 `defaultCell.key` 与 `defaultCell.value`。
 * 内容入口需在显式键值对（`entries`）、数据展开（`data`）与示意骨架（`skeleton`）中三选一，
 * 仅 `data` 分支可配置 `dataExpand`，`entries` 分支允许在键与值单元格中嵌入 Vanilla 绘制节点
 */
export type InputMap = Omit<IRMap, 'namespace' | 'type' | 'entries' | 'data' | 'dataExpand' | 'skeleton'> &
  (
    | {
        /** 按顺序声明的显式键值对列表，与 `data`、`skeleton` 互斥 */
        entries: Array<{
          /** 键单元格的纯文本或支持嵌入 Vanilla 绘制节点的单元格配置 */
          key: string | InputCell;
          /** 值单元格的纯文本或支持嵌入 Vanilla 绘制节点的单元格配置 */
          value: string | InputCell;
        }>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 用于自动展开键值对的数据对象，与 `entries`、`skeleton` 互斥 */
        data: NonNullable<IRMap['data']>;
        skeleton?: never;
        entries?: never;
        /**
         * 嵌套对象与数组的递归展开策略，仅在 `data` 入口下生效
         * @default true
         */
        dataExpand?: IRMap['dataExpand'];
      }
    | {
        /** 不含真实数据的键值表示意骨架，与 `entries`、`data` 互斥 */
        skeleton: NonNullable<IRMap['skeleton']>;
        entries?: never;
        data?: never;
        dataExpand?: never;
      }
  );

/**
 * 将键值表（`InputMap`）输入下沉为 Standard `map` 复合节点的 Vanilla 嵌入适配器
 * @description `skeleton` 分支装配键值表与路径裁剪 provider 依赖；`data` 分支统一装配嵌套数据展开所需的数组、键值表与路径裁剪 provider 依赖；
 * `entries` 分支会委托 `context.normalizeChildren` 归一化每个条目的键与值单元格内的 Vanilla 绘制节点，
 * 合并嵌套依赖并将运行时输入路径重映射到对应键或值单元格位置。
 * 当 `entries` 分支缺少 `context.normalizeChildren` 或单元格绘制内容未恰好生成一个子节点时，会抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 */
export const mapInputEmbedAdapter: InputEmbedAdapter<InputMap> = {
  kind: standardMapEmbedKind,
  lower: (props, context) => {
    if (props.skeleton !== undefined)
      return {
        node: createMap({ namespace: 'standard', type: 'map', ...props }),
        providerDependencies: { roots: [mapProvider.key], providers: [mapProvider, pathClipProvider] },
      };

    if (props.data !== undefined)
      return {
        node: createMap({ namespace: 'standard', type: 'map', ...props }),
        providerDependencies: dataCellDependencies,
      };

    const { entries, ...input } = props;
    const normalized = createCellCollector(context, mapProvider);
    return {
      node: createMap({
        namespace: 'standard',
        type: 'map',
        ...input,
        entries: entries.map((entry, index) => ({
          key: normalized.normalize(entry.key, ['entries', index, 'key']),
          value: normalized.normalize(entry.value, ['entries', index, 'value']),
        })),
      }),
      providerDependencies: normalized.providerDependencies,
      ...(normalized.runtimeInputs.length ? { runtimeInputs: normalized.runtimeInputs } : {}),
      ...(normalized.authoringSites.length === 0 ? {} : { authoringSites: normalized.authoringSites }),
    };
  },
};

/**
 * 创建键值表（Map）组件的 Vanilla 嵌入节点，用于按顺序展示键值对双列结构
 * @description 若传入 `input.id`，该标识会同时用作外层嵌入节点与编译后键值表节点的身份标识
 * @param input 使用显式键值对（`entries`）、JSON 对象（`data`）或示意骨架（`skeleton`）的键值表配置
 * @returns 绑定 `mapInputEmbedAdapter` 的嵌入节点，并保留对 `input` 的引用；单元格内容归一化与校验在场景归一化与编译阶段执行
 */
export const map = (input: InputMap): InputEmbed<InputMap> =>
  embed({
    adapter: mapInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
