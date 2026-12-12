import type { IRGridLayoutItem } from '@retikz/layout';
import { createGridLayout, gridLayoutProvider } from '@retikz/layout';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import type { GridLayoutOptions } from './normalize';
import { normalizeLayoutItems } from './normalize';

/** 网格布局嵌入项在场景归一化中使用的稳定类型标识 */
const gridLayoutEmbedKind = 'layout.gridLayout';

/**
 * 网格布局的 Vanilla 嵌入适配器
 * @description 在场景归一化阶段将 `GridLayoutOptions` 中的直属子项转换为 Core IR，生成网格布局复合节点，
 * 同时注册 `gridLayoutProvider`、汇总子级依赖并转发 `guides` 等运行时输入
 */
export const gridLayoutInputEmbedAdapter: InputEmbedAdapter<GridLayoutOptions> = {
  kind: gridLayoutEmbedKind,
  lower: (props, context) => {
    const { children, guides, ...input } = props;
    const normalized = normalizeLayoutItems<IRGridLayoutItem>(children, context, guides);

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

/**
 * 创建网格布局容器的 Vanilla 嵌入输入
 * @param options 容器箱体、行列轨道、自动放置、重叠策略、间距、对齐、辅助参考线及直属子项配置
 * @param authoring 可选的自定义来源元数据，会在场景归一化时原样保留供上层消费，不进入持久化 IR
 * @returns 可直接加入场景或父级布局的 `InputEmbed` 对象
 */
export const gridLayout = (options: GridLayoutOptions, authoring?: unknown): InputEmbed<GridLayoutOptions> =>
  embed({
    adapter: gridLayoutInputEmbedAdapter,
    props: options,
    ...(authoring === undefined ? {} : { authoring }),
  });
