import { pathClipProvider } from '@retikz/extension';
import type { IRChain, IRChainConnection, IRChainParallel, IRChainItem } from '@retikz/standard/collection';
import { chainProvider, createChain } from '@retikz/standard/collection';
import { embed } from '@retikz/vanilla';
import type { InputPath, InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';
import { normalizePath } from '@retikz/vanilla';

import { standardChainEmbedKind } from '../constants';
import { createCellCollector, dataCellDependencies } from './cell';
import type { InputCell } from './cell';

/** 链（Chain）连接线的 Vanilla 输入配置，在 `IRChainConnection` 基础上为 `path` 增加 Vanilla 箭头方向简写（`arrow`）支持 */
export type InputChainConnection = IRChainConnection extends infer TConnection
  ? TConnection extends IRChainConnection
    ? Omit<TConnection, 'path'> & {
        /** 连接线路径样式与标记配置，除核心路径字段外还支持 Vanilla 的 `arrow` 箭头方向简写 */
        path?: Omit<NonNullable<TConnection['path']>, 'arrow'> & Pick<InputPath, 'arrow'>;
      }
    : never
  : never;

/** 链（Chain）中的递归节点项，可为纯文本单元、支持嵌入 Vanilla 绘制节点的单元格对象，或包含多条有序分支的并行区块 */
export type InputChainItem =
  | string
  | (InputCell & {
      /** 标识当前项为单个链式单元格，用于与并行区块区分 */
      kind: 'cell';
    })
  | (Omit<IRChainParallel, 'branches' | 'defaultConnection'> & {
      /** 并行区块内按展示顺序排列的分支列表 */
      branches: Array<{
        /** 当前分支中按顺序串联的递归链项列表 */
        items: Array<InputChainItem>;
      }>;
      /** 当前并行区块内部的默认连接线覆盖配置，支持 Vanilla 箭头方向简写 */
      defaultConnection?: InputChainConnection;
    });

/**
 * 链（Chain）组件的 Vanilla 输入类型，沿用 `IRChain` 的结构与连接配置并省略由适配器补齐的 `namespace` 与 `type`
 * @description 连接线配置支持 Vanilla 箭头方向简写；内容入口需在显式链项（`items`）、数据展开（`data`）与示意骨架（`skeleton`）中三选一，
 * 仅 `data` 分支可配置 `dataExpand`，`items` 分支支持在单元格内递归嵌入 Vanilla 绘制节点
 */
export type InputChain = Omit<
  IRChain,
  'namespace' | 'type' | 'items' | 'data' | 'skeleton' | 'dataExpand' | 'defaultConnection'
> & {
  /** 链整体的默认连接线配置，支持 Vanilla 箭头方向简写 */
  defaultConnection?: InputChainConnection;
} & (
    | {
        /** 显式声明的串行链项与并行分支列表，与 `data`、`skeleton` 互斥 */
        items: Array<InputChainItem>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 用于自动展开链项的数据源，与 `items`、`skeleton` 互斥 */
        data: NonNullable<IRChain['data']>;
        items?: never;
        skeleton?: never;
        /**
         * 嵌套对象与数组的递归展开策略，仅在 `data` 入口下生效
         * @default true
         */
        dataExpand?: IRChain['dataExpand'];
      }
    | {
        /** 不含真实数据的链式示意骨架，与 `items`、`data` 互斥 */
        skeleton: NonNullable<IRChain['skeleton']>;
        items?: never;
        data?: never;
        dataExpand?: never;
      }
  );

/**
 * 将链连接线的 Vanilla 路径配置归一化为 `IRChainConnection`
 * @description 通过 `normalizePath` 展开 `arrow` 箭头简写并剔除临时几何字段，仅保留路径外观与标记配置；
 * 当输入显式声明了 `arrow` 或 `marks` 时，保留显式空数组 `marks: []` 以覆盖默认连接线标记
 * @param defaultConnection 待归一化的 Vanilla 连接线配置
 * @returns 可直接写入 `IRChain` 的标准连接线配置
 */
const normalizeConnection = (defaultConnection: InputChainConnection): IRChainConnection => {
  const { path: inputPath, ...connection } = defaultConnection;
  if (inputPath === undefined) return connection;

  const { type, children, ...path } = normalizePath({
    type: 'path',
    ...inputPath,
    way: [
      [0, 0],
      [1, 0],
    ],
  });
  void type;
  void children;
  const explicit = inputPath.arrow !== undefined || inputPath.marks !== undefined;

  return { ...connection, path: { ...path, ...(explicit ? { marks: path.marks ?? [] } : {}) } };
};

/**
 * 将链（`InputChain`）输入下沉为 Standard `chain` 复合节点的 Vanilla 嵌入适配器
 * @description 下沉时会先将顶层与各并行区块的 `defaultConnection` 中的箭头简写归一化为标准路径标记。
 * `skeleton` 分支装配链与路径裁剪 provider 依赖；`data` 分支额外装配嵌套数据展开所需的数组与键值表 provider 依赖；
 * `items` 分支会递归遍历串行项与并行分支，委托 `context.normalizeChildren` 将单元格内的 Vanilla 绘制节点转换为 Core IR，
 * 合并嵌套依赖并重映射运行时输入路径。当 `items` 分支缺少 `context.normalizeChildren` 或单元格绘制内容未恰好生成一个子节点时，
 * 会抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 */
export const chainInputEmbedAdapter: InputEmbedAdapter<InputChain> = {
  kind: standardChainEmbedKind,
  lower: (props, context) => {
    const {
      defaultConnection,
      items: sourceItems,
      data: sourceData,
      skeleton: sourceSkeleton,
      dataExpand,
      ...input
    } = props;
    const common = {
      namespace: 'standard',
      type: 'chain',
      ...input,
      ...(defaultConnection === undefined ? {} : { defaultConnection: normalizeConnection(defaultConnection) }),
    } as const;
    if (sourceItems === undefined)
      return {
        node: createChain({
          ...common,
          ...(sourceData !== undefined
            ? { data: sourceData, ...(dataExpand === undefined ? {} : { dataExpand }) }
            : { skeleton: sourceSkeleton }),
        }),
        providerDependencies: {
          roots: [chainProvider.key, ...(sourceData !== undefined ? dataCellDependencies.roots : [])],
          providers: [
            chainProvider,
            pathClipProvider,
            ...(sourceData !== undefined ? dataCellDependencies.providers : []),
          ],
        },
      };

    const normalized = createCellCollector(context, chainProvider);
    const rebuild = (items: Array<InputChainItem>, path: Array<string | number>): Array<IRChainItem> =>
      items.map((item, index) => {
        if (typeof item === 'string') return item;
        if (item.kind === 'cell') return normalized.normalizeObject(item, [...path, index]);
        const { defaultConnection: blockConnection, ...block } = item;
        const { branches } = block;

        return {
          ...block,
          ...(blockConnection === undefined ? {} : { defaultConnection: normalizeConnection(blockConnection) }),
          branches: branches.map((branch, b) => ({
            items: rebuild(branch.items, [...path, index, 'branches', b, 'items']),
          })),
        };
      });

    return {
      node: createChain({ ...common, items: rebuild(sourceItems, ['items']) }),
      providerDependencies: normalized.providerDependencies,
      ...(normalized.runtimeInputs.length ? { runtimeInputs: normalized.runtimeInputs } : {}),
      ...(normalized.authoringSites.length ? { authoringSites: normalized.authoringSites } : {}),
    };
  },
};

/**
 * 创建链（Chain）组件的 Vanilla 嵌入节点，用于展示带连接线的串行节点序列与嵌套并行分支
 * @description 若传入 `input.id`，该标识会同时用作外层嵌入节点与编译后链节点的身份标识
 * @param input 使用显式链项（`items`）、数据展开（`data`）或示意骨架（`skeleton`）的链配置
 * @returns 绑定 `chainInputEmbedAdapter` 的嵌入节点，并保留对 `input` 的引用；箭头简写展开、嵌套单元格归一化与校验在后续阶段执行
 */
export const chain = (input: InputChain): InputEmbed<InputChain> =>
  embed({
    adapter: chainInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
