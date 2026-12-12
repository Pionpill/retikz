import type { IROverlayLayoutItem } from '@retikz/layout';
import { createOverlayLayout, overlayLayoutProvider } from '@retikz/layout';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import type { OverlayLayoutOptions } from './normalize';
import { normalizeLayoutItems } from './normalize';

/** 叠放布局嵌入项在场景归一化中使用的稳定类型标识 */
const overlayLayoutEmbedKind = 'layout.overlayLayout';

/**
 * 叠放布局的 Vanilla 嵌入适配器
 * @description 在场景归一化阶段将 `OverlayLayoutOptions` 中的直属子项转换为 Core IR，生成叠放布局复合节点，
 * 同时注册 `overlayLayoutProvider`、汇总子级依赖并转发 `guides` 等运行时输入
 */
export const overlayLayoutInputEmbedAdapter: InputEmbedAdapter<OverlayLayoutOptions> = {
  kind: overlayLayoutEmbedKind,
  lower: (props, context) => {
    const { children, guides, ...input } = props;
    const normalized = normalizeLayoutItems<IROverlayLayoutItem>(children, context, guides);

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

/**
 * 创建叠放布局容器的 Vanilla 嵌入输入
 * @param options 容器箱体、默认对齐、辅助参考线及直属子项配置
 * @param authoring 可选的自定义来源元数据，会在场景归一化时原样保留供上层消费，不进入持久化 IR
 * @returns 可直接加入场景或父级布局的 `InputEmbed` 对象
 */
export const overlayLayout = (options: OverlayLayoutOptions, authoring?: unknown): InputEmbed<OverlayLayoutOptions> =>
  embed({
    adapter: overlayLayoutInputEmbedAdapter,
    props: options,
    ...(authoring === undefined ? {} : { authoring }),
  });
