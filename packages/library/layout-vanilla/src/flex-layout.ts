import type { IRFlexLayoutItem } from '@retikz/layout';
import { createFlexLayout, flexLayoutProvider } from '@retikz/layout';
import { embed } from '@retikz/vanilla';
import type { InputEmbed, InputEmbedAdapter } from '@retikz/vanilla';

import type { FlexLayoutOptions } from './normalize';
import { normalizeLayoutItems } from './normalize';

/** 弹性布局嵌入项在场景归一化中使用的稳定类型标识 */
const flexLayoutEmbedKind = 'layout.flexLayout';

/**
 * 弹性布局的 Vanilla 嵌入适配器
 * @description 在场景归一化阶段将 `FlexLayoutOptions` 中的直属子项转换为 Core IR，生成弹性布局复合节点，
 * 同时注册 `flexLayoutProvider`、汇总子级依赖并转发 `guides` 等运行时输入
 */
export const flexLayoutInputEmbedAdapter: InputEmbedAdapter<FlexLayoutOptions> = {
  kind: flexLayoutEmbedKind,
  lower: (props, context) => {
    const { children, guides, ...input } = props;
    const normalized = normalizeLayoutItems<IRFlexLayoutItem>(children, context, guides);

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

/**
 * 创建弹性布局容器的 Vanilla 嵌入输入
 * @param options 容器箱体、主轴方向、换行、间距、对齐、辅助参考线及直属子项配置
 * @param authoring 可选的自定义来源元数据，会在场景归一化时原样保留供上层消费，不进入持久化 IR
 * @returns 可直接加入场景或父级布局的 `InputEmbed` 对象
 */
export const flexLayout = (options: FlexLayoutOptions, authoring?: unknown): InputEmbed<FlexLayoutOptions> =>
  embed({
    adapter: flexLayoutInputEmbedAdapter,
    props: options,
    ...(authoring === undefined ? {} : { authoring }),
  });
