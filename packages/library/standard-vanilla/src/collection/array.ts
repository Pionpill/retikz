import { pathClipProvider } from '@retikz/extension';
import type { IRArray, IRArrayCell } from '@retikz/standard/collection';
import { createArray, arrayProvider } from '@retikz/standard/collection';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { standardArrayEmbedKind } from '../shared/constants';
import type { InputCell } from './cell';
import { dataCellDependencies, createCellCollector } from './cell';

/**
 * Array 的 Vanilla authoring 输入
 * @description items、data 与 skeleton 三选一；dataExpand 仅用于 data 入口。其余字段沿用 IRArray，namespace 与 type 由 adapter 补齐
 */
type ArrayAuthorInput<TSource> = TSource extends { items: Array<unknown> }
  ? Omit<TSource, 'namespace' | 'type' | 'items'> & { items: Array<string | InputCell<IRArrayCell>> }
  : Omit<TSource, 'namespace' | 'type'>;

export type InputArray = ArrayAuthorInput<IRArray>;

/** 将 Array 输入与嵌套内容交给根级 traversal */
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
 * 创建 Array embed；显式 input.id 同时用作领域与 embed 身份
 * @param input 使用显式单元格、JSON 数组或示意骨架的 Array 输入
 * @returns 持有原始 input 引用的 embed；内容归一与校验在后续 adapter 和编译阶段执行
 */
export const array = (input: InputArray): InputEmbed<InputArray> =>
  embed({
    adapter: arrayInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
