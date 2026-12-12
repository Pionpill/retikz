import { pathClipProvider } from '@retikz/extension';
import type { IRStack, IRCell } from '@retikz/standard/collection';
import { createStack, stackProvider } from '@retikz/standard/collection';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import { standardStackEmbedKind } from '../constants';
import type { InputCell } from './cell';
import { dataCellDependencies, createCellCollector } from './cell';

/**
 * 栈（Stack）组件的 Vanilla 输入类型，沿用 `IRStack` 的全部配置并省略由适配器补齐的 `namespace` 与 `type`
 * @description 单元格按栈底到栈顶顺序排列（最后一项位于开放端）。内容入口需在显式单元格列表（`items`）、JSON 数组（`data`）与示意骨架（`skeleton`）中三选一；
 * 仅 `data` 分支可配置 `dataExpand`，`items` 分支允许在单元格内嵌入 Vanilla 绘制节点
 */
export type InputStack = Omit<IRStack, 'namespace' | 'type' | 'items' | 'data' | 'dataExpand' | 'skeleton'> &
  (
    | {
        /** 按栈底到栈顶顺序声明的文本或单元格列表（最后一项位于栈顶），与 `data`、`skeleton` 互斥 */
        items: Array<string | InputCell<IRCell>>;
        data?: never;
        skeleton?: never;
        dataExpand?: never;
      }
    | {
        /** 按栈底到栈顶顺序排列的 JSON 数据数组，与 `items`、`skeleton` 互斥 */
        data: NonNullable<IRStack['data']>;
        skeleton?: never;
        items?: never;
        /**
         * 嵌套对象与数组的递归展开策略，仅在 `data` 入口下生效
         * @default true
         */
        dataExpand?: IRStack['dataExpand'];
      }
    | {
        /** 不含真实数据的栈示意骨架，与 `items`、`data` 互斥 */
        skeleton: NonNullable<IRStack['skeleton']>;
        items?: never;
        data?: never;
        dataExpand?: never;
      }
  );

/**
 * 将栈（`InputStack`）输入下沉为 Standard `stack` 复合节点的 Vanilla 嵌入适配器
 * @description `skeleton` 分支装配栈与路径裁剪 provider 依赖；`data` 分支额外装配嵌套数据展开所需的数组与键值表 provider 依赖；
 * `items` 分支会委托 `context.normalizeChildren` 逐格归一化嵌入的 Vanilla 绘制节点，合并嵌套依赖并将运行时输入路径重映射到各单元格位置。
 * 当 `items` 分支缺少 `context.normalizeChildren` 或单元格绘制内容未恰好生成一个子节点时，会抛出 `AuthoringInvalid` 类型的 `RetikzStandardError`
 */
export const stackInputEmbedAdapter: InputEmbedAdapter<InputStack> = {
  kind: standardStackEmbedKind,
  lower: (props, context) => {
    if (props.skeleton !== undefined)
      return {
        node: createStack({ namespace: 'standard', type: 'stack', ...props }),
        providerDependencies: { roots: [stackProvider.key], providers: [stackProvider, pathClipProvider] },
      };

    if (props.data !== undefined)
      return {
        node: createStack({ namespace: 'standard', type: 'stack', ...props }),
        providerDependencies: {
          roots: [stackProvider.key, ...dataCellDependencies.roots],
          providers: [stackProvider, ...dataCellDependencies.providers],
        },
      };

    const { items, ...input } = props;
    const normalized = createCellCollector(context, stackProvider);

    return {
      node: createStack({
        namespace: 'standard',
        type: 'stack',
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
 * 创建栈（Stack）组件的 Vanilla 嵌入节点，按栈底到栈顶顺序展示带开放端边框的堆叠单元格
 * @description 若传入 `input.id`，该标识会同时用作外层嵌入节点与编译后栈节点的身份标识
 * @param input 使用显式单元格（`items`）、JSON 数组（`data`）或示意骨架（`skeleton`）的栈配置
 * @returns 绑定 `stackInputEmbedAdapter` 的嵌入节点，并保留对 `input` 的引用；单元格内容归一化与校验在场景归一化与编译阶段执行
 */
export const stack = (input: InputStack): InputEmbed<InputStack> =>
  embed({
    adapter: stackInputEmbedAdapter,
    ...(input.id === undefined ? {} : { id: input.id }),
    props: input,
  });
