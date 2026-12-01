import { pathClipProvider } from '@retikz/extension';
import type { IRQueue, IRCell } from '@retikz/standard/collection';
import { createQueue, queueProvider } from '@retikz/standard/collection';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { standardQueueEmbedKind } from '../shared/constants';
import type { InputCell } from './cell';
import { dataCellDependencies, createCellCollector } from './cell';

/**
 * Queue 的 Vanilla authoring 输入
 * @description items、data 与 skeleton 三选一；dataExpand 仅用于 data 入口。其余字段沿用 IRQueue，namespace 与 type 由 adapter 补齐
 */
export type InputQueue = Omit<IRQueue, 'namespace' | 'type' | 'items' | 'data' | 'dataExpand' | 'skeleton'> &
  (
    | {
        /** 按顺序提供的文本或单元格，与数据和骨架入口互斥 */
        items: Array<string | InputCell<IRCell>>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 用于展开单元格的数据，与显式单元格和骨架入口互斥 */
        data: NonNullable<IRQueue['data']>;
        skeleton?: never;
        items?: never;
        /** 仅用于数据入口的展开策略 */
        dataExpand?: IRQueue['dataExpand'];
      }
    | {
        /** 用于构造空单元格的结构声明，与其它内容入口互斥 */
        skeleton: NonNullable<IRQueue['skeleton']>;
        items?: never;
        data?: never;
        dataExpand?: never;
      }
  );

/** 将 Queue 输入与嵌套内容交给根级 traversal */
export const queueInputEmbedAdapter: InputEmbedAdapter<InputQueue> = {
  kind: standardQueueEmbedKind,
  lower: (props, context) => {
    if (props.skeleton !== undefined)
      return {
        node: createQueue({ namespace: 'standard', type: 'queue', ...props }),
        providerDependencies: { roots: [queueProvider.key], providers: [queueProvider, pathClipProvider] },
      };

    if (props.data !== undefined)
      return {
        node: createQueue({ namespace: 'standard', type: 'queue', ...props }),
        providerDependencies: {
          roots: [queueProvider.key, ...dataCellDependencies.roots],
          providers: [queueProvider, ...dataCellDependencies.providers],
        },
      };

    const { items, ...input } = props;
    const normalized = createCellCollector(context, queueProvider);

    return {
      node: createQueue({
        namespace: 'standard',
        type: 'queue',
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
 * 创建 Queue embed；显式 input.id 同时用作领域与 embed 身份
 * @param input 使用显式单元格、JSON 数组或示意骨架的 Queue 输入
 * @returns 持有原始 input 引用的 embed；内容归一与校验在后续 adapter 和编译阶段执行
 */
export const queue = (input: InputQueue): InputEmbed<InputQueue> =>
  embed({
    adapter: queueInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
