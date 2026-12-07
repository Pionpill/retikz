import type { InputFlexLayoutItemConfig } from '@retikz/layout';
import { createFlexLayout, flexLayoutProvider } from '@retikz/layout';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import type { FlexLayoutOptions } from './normalize';
import { normalizeLayoutItems } from './normalize';

/** Vanilla Flex 布局嵌入项的稳定类别 */
const flexLayoutEmbedKind = 'layout.flexLayout';

/** Layout Flex 布局的 InputEmbed adapter */
export const flexLayoutInputEmbedAdapter: InputEmbedAdapter<FlexLayoutOptions> = {
  kind: flexLayoutEmbedKind,
  lower: (props, context) => {
    const { children, guides, ...input } = props;
    const normalized = normalizeLayoutItems<InputFlexLayoutItemConfig>(children, context, guides);

    return {
      runtimeInputs: normalized.runtimeInputs,
      node: createFlexLayout({ ...input, children: normalized.items }),
      providerDependencies: {
        roots: [flexLayoutProvider.key, ...normalized.providerDependencies.roots],
        providers: [flexLayoutProvider, ...normalized.providerDependencies.providers],
      },
      ...(normalized.authoringSites.length === 0 ? {} : { authoringSites: normalized.authoringSites }),
    };
  },
};

/** 创建FlexLayout 嵌入项
 * @param options 容器与子项输入，保留传入对象引用
 * @param authoring 归一化时保留的不透明声明数据；省略时不附加声明
 * @returns 由布局适配器消费的 InputEmbed，不在创建时求解布局
 */
export const flexLayout = (options: FlexLayoutOptions, authoring?: unknown): InputEmbed<FlexLayoutOptions> =>
  embed({
    adapter: flexLayoutInputEmbedAdapter,
    props: options,
    ...(authoring === undefined ? {} : { authoring }),
  });
