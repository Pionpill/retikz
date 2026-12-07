import type { InputOverlayLayoutItemConfig } from '@retikz/layout';
import { createOverlayLayout, overlayLayoutProvider } from '@retikz/layout';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import type { OverlayLayoutOptions } from './normalize';
import { normalizeLayoutItems } from './normalize';

/** Vanilla Overlay 布局嵌入项的稳定类别 */
const overlayLayoutEmbedKind = 'layout.overlayLayout';

/** Layout Overlay 布局的 InputEmbed adapter */
export const overlayLayoutInputEmbedAdapter: InputEmbedAdapter<OverlayLayoutOptions> = {
  kind: overlayLayoutEmbedKind,
  lower: (props, context) => {
    const { children, guides, ...input } = props;
    const normalized = normalizeLayoutItems<InputOverlayLayoutItemConfig>(children, context, guides);

    return {
      runtimeInputs: normalized.runtimeInputs,
      node: createOverlayLayout({ ...input, children: normalized.items }),
      providerDependencies: {
        roots: [overlayLayoutProvider.key, ...normalized.providerDependencies.roots],
        providers: [overlayLayoutProvider, ...normalized.providerDependencies.providers],
      },
      ...(normalized.authoringSites.length === 0 ? {} : { authoringSites: normalized.authoringSites }),
    };
  },
};

/** 创建OverlayLayout 嵌入项
 * @param options 容器与子项输入，保留传入对象引用
 * @param authoring 归一化时保留的不透明声明数据；省略时不附加声明
 * @returns 由布局适配器消费的 InputEmbed，不在创建时求解布局
 */
export const overlayLayout = (options: OverlayLayoutOptions, authoring?: unknown): InputEmbed<OverlayLayoutOptions> =>
  embed({
    adapter: overlayLayoutInputEmbedAdapter,
    props: options,
    ...(authoring === undefined ? {} : { authoring }),
  });
