import { pathClipProvider } from '@retikz/extension';
import type { IRArray, IRArrayCell } from '@retikz/standard/collection';
import { createArray, arrayProvider } from '@retikz/standard/collection';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { standardArrayEmbedKind } from '../constants';
import type { InputCell } from './cell';
import { dataCellDependencies, createCellCollector } from './cell';

type ArrayAuthorInput<TSource> = TSource extends { items: Array<unknown> }
  ? Omit<TSource, 'namespace' | 'type' | 'items'> & { items: Array<string | InputCell<IRArrayCell>> }
  : Omit<TSource, 'namespace' | 'type'>;

/**
 * 数组（Array）组件的 Vanilla 输入类型，沿用 `IRArray` 的全部配置并省略由适配器补齐的 `namespace` 与 `type`
 * @description 内容入口需在显式单元格列表（`items`）、JSON 数组（`data`）与示意骨架（`skeleton`）中三选一；
 * 仅 `data` 分支可配置 `dataExpand`，`items` 分支允许在单元格内嵌入 Vanilla 绘制节点
 */
export type InputArray = ArrayAuthorInput<IRArray>;

/**
 * 将数组（`InputArray`）输入下沉为 Standard `array` 复合节点的 Vanilla 嵌入适配器
 * @description `skeleton` 分支装配数组与路径裁剪 provider 依赖；`data` 分支统一装配嵌套数据展开所需的数组、键值表与路径裁剪 provider 依赖；
 * `items` 分支会委托 `context.normalizeChildren` 逐格归一化嵌入的 Vanilla 绘制节点，合并嵌套依赖并将运行时输入路径重映射到各单元格位置。
 * 当 `items` 分支缺少 `context.normalizeChildren` 或单元格绘制内容未恰好生成一个子节点时，会抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 */
export const arrayInputEmbedAdapter: InputEmbedAdapter<InputArray> = {
  kind: standardArrayEmbedKind,
  lower: (props, context) => {
    if (props.skeleton !== undefined)
      return {
        node: createArray({ namespace: 'standard', type: 'array', ...props }),
        providerDependencies: { roots: [arrayProvider.key], providers: [arrayProvider, pathClipProvider] },
      };

    if (props.data !== undefined)
      return {
        node: createArray({ namespace: 'standard', type: 'array', ...props }),
        providerDependencies: dataCellDependencies,
      };

    const { items, ...input } = props;
    const normalized = createCellCollector(context, arrayProvider);

    return {
      node: createArray({
        namespace: 'standard',
        type: 'array',
        ...input,
        items: items.map((cell, index) => normalized.normalize(cell, ['items', index])),
      }),
      providerDependencies: normalized.providerDependencies,
      ...(normalized.runtimeInputs.length ? { runtimeInputs: normalized.runtimeInputs } : {}),
      ...(normalized.authoringSites.length === 0 ? {} : { authoringSites: normalized.authoringSites }),
    };
  },
};

/**
 * 创建数组（Array）组件的 Vanilla 嵌入节点，用于按行或列展示一维单元格序列
 * @description 若传入 `input.id`，该标识会同时用作外层嵌入节点与编译后数组节点的身份标识
 * @param input 使用显式单元格（`items`）、JSON 数组（`data`）或示意骨架（`skeleton`）的数组配置
 * @returns 绑定 `arrayInputEmbedAdapter` 的嵌入节点，并保留对 `input` 的引用；单元格内容归一化与校验在场景归一化与编译阶段执行
 */
export const array = (input: InputArray): InputEmbed<InputArray> =>
  embed({
    adapter: arrayInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
