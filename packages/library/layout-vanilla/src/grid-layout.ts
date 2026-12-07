import type { InputGridLayoutItemConfig } from '@retikz/layout';
import { createGridLayout, gridLayoutProvider } from '@retikz/layout';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import type { GridLayoutOptions } from './normalize';
import { normalizeLayoutItems } from './normalize';

/** Vanilla Grid 布局嵌入项的稳定类别 */
const gridLayoutEmbedKind = 'layout.gridLayout';

/** Layout Grid 布局的 InputEmbed adapter */
export const gridLayoutInputEmbedAdapter: InputEmbedAdapter<GridLayoutOptions> = {
  kind: gridLayoutEmbedKind,
  lower: (props, context) => {
    const { children, guides, ...input } = props;
    const normalized = normalizeLayoutItems<InputGridLayoutItemConfig>(children, context, guides);

    return {
      runtimeInputs: normalized.runtimeInputs,
      node: createGridLayout({ ...input, children: normalized.items }),
      providerDependencies: {
        roots: [gridLayoutProvider.key, ...normalized.providerDependencies.roots],
        providers: [gridLayoutProvider, ...normalized.providerDependencies.providers],
      },
      ...(normalized.authoringSites.length === 0 ? {} : { authoringSites: normalized.authoringSites }),
    };
  },
};

/** 创建GridLayout 嵌入项
 * @param options 容器与子项输入，保留传入对象引用
 * @param authoring 归一化时保留的不透明声明数据；省略时不附加声明
 * @returns 由布局适配器消费的 InputEmbed，不在创建时求解布局
 */
export const gridLayout = (options: GridLayoutOptions, authoring?: unknown): InputEmbed<GridLayoutOptions> =>
  embed({
    adapter: gridLayoutInputEmbedAdapter,
    props: options,
    ...(authoring === undefined ? {} : { authoring }),
  });
