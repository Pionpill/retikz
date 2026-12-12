import { pathClipProvider } from '@retikz/extension';
import type { IRMatrix } from '@retikz/standard/collection';
import { createMatrix, matrixProvider } from '@retikz/standard/collection';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { standardMatrixEmbedKind } from '../constants';
import type { InputCell } from './cell';
import { dataCellDependencies, createCellCollector } from './cell';

/**
 * 矩阵（Matrix）组件的 Vanilla 输入类型，沿用 `IRMatrix` 的全部配置并省略由适配器补齐的 `namespace` 与 `type`
 * @description 内容入口需在显式二维单元格（`items`）、二维数据（`data`）与示意骨架（`skeleton`）中三选一；
 * 仅 `data` 分支可配置 `dataExpand`，`items` 分支允许在单元格内嵌入 Vanilla 绘制节点
 */
export type InputMatrix = Omit<IRMatrix, 'namespace' | 'type' | 'items' | 'data' | 'skeleton' | 'dataExpand'> &
  (
    | {
        /** 按行排列的二维单元格列表，与 `data`、`skeleton` 互斥 */
        items: Array<Array<string | InputCell>>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 用于自动展开矩阵单元格的二维数据，与 `items`、`skeleton` 互斥 */
        data: NonNullable<IRMatrix['data']>;
        items?: never;
        skeleton?: never;
        /**
         * 嵌套对象与数组的递归展开策略，仅在 `data` 入口下生效
         * @default true
         */
        dataExpand?: IRMatrix['dataExpand'];
      }
    | {
        /** 不含真实数据的矩阵行列示意骨架，与 `items`、`data` 互斥 */
        skeleton: NonNullable<IRMatrix['skeleton']>;
        items?: never;
        data?: never;
        dataExpand?: never;
      }
  );

/**
 * 将矩阵（`InputMatrix`）输入下沉为 Standard `matrix` 复合节点的 Vanilla 嵌入适配器
 * @description `skeleton` 分支装配矩阵与路径裁剪 provider 依赖；`data` 分支额外装配嵌套数据展开所需的数组与键值表 provider 依赖；
 * `items` 分支会按行列遍历二维数组并委托 `context.normalizeChildren` 归一化单元格内的 Vanilla 绘制节点，
 * 合并嵌套依赖并将运行时输入路径重映射到对应行列位置。
 * 当 `items` 分支缺少 `context.normalizeChildren` 或单元格绘制内容未恰好生成一个子节点时，会抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 */
export const matrixInputEmbedAdapter: InputEmbedAdapter<InputMatrix> = {
  kind: standardMatrixEmbedKind,
  lower: (props, context) => {
    if (props.skeleton !== undefined)
      return {
        node: createMatrix({ namespace: 'standard', type: 'matrix', ...props }),
        providerDependencies: { roots: [matrixProvider.key], providers: [matrixProvider, pathClipProvider] },
      };

    if (props.data !== undefined)
      return {
        node: createMatrix({ namespace: 'standard', type: 'matrix', ...props }),
        providerDependencies: {
          roots: [matrixProvider.key, ...dataCellDependencies.roots],
          providers: [matrixProvider, ...dataCellDependencies.providers],
        },
      };

    const { items, ...input } = props;
    const normalized = createCellCollector(context, matrixProvider);
    return {
      node: createMatrix({
        namespace: 'standard',
        type: 'matrix',
        ...input,
        items: items.map((row, r) => row.map((cell, c) => normalized.normalize(cell, ['items', r, c]))),
      }),
      providerDependencies: normalized.providerDependencies,
      ...(normalized.runtimeInputs.length ? { runtimeInputs: normalized.runtimeInputs } : {}),
      ...(normalized.authoringSites.length === 0 ? {} : { authoringSites: normalized.authoringSites }),
    };
  },
};

/**
 * 创建矩阵（Matrix）组件的 Vanilla 嵌入节点，用于按行列网格展示二维单元格结构
 * @description 若传入 `input.id`，该标识会同时用作外层嵌入节点与编译后矩阵节点的身份标识
 * @param input 使用显式二维单元格（`items`）、二维数据（`data`）或示意骨架（`skeleton`）的矩阵配置
 * @returns 绑定 `matrixInputEmbedAdapter` 的嵌入节点，并保留对 `input` 的引用；单元格内容归一化与校验在场景归一化与编译阶段执行
 */
export const matrix = (input: InputMatrix): InputEmbed<InputMatrix> =>
  embed({
    adapter: matrixInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
