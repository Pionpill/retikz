import type { IRScope } from '@retikz/core';
import { createPlotProviderContribution, PLOT_NAMESPACE } from '@retikz/plot';
import type { IRPlot } from '@retikz/plot';
import type { InputEmbedAdapter, InputEmbedContext } from '@retikz/vanilla';

import { normalizePlotSource } from './spec';
import type { InputPlotEmbed } from './spec';

/** 将 Plot 根节点包进可选的面板 Scope */
const wrapPlotPanel = (node: IRPlot, panel: InputPlotEmbed['panel']): IRPlot | IRScope => {
  if (panel === undefined) return node;

  const { position, transforms, zIndex, clip, theme } = panel;
  if (
    position === undefined &&
    transforms === undefined &&
    zIndex === undefined &&
    clip === undefined &&
    theme === undefined
  )
    return node;

  return {
    type: 'scope',
    ...(position === undefined ? {} : { position }),
    ...(transforms === undefined ? {} : { transforms }),
    ...(zIndex === undefined ? {} : { zIndex }),
    ...(clip === undefined ? {} : { clip }),
    ...(theme === undefined ? {} : { theme }),
    children: [node],
  };
};

/** 将 Plot 编写输入或 IR 规范下沉为 Core 节点与依赖提供者的 `InputEmbed` 适配器 */
export const plotInputEmbedAdapter = {
  kind: PLOT_NAMESPACE,
  lower: (props: InputPlotEmbed, _context: InputEmbedContext) => {
    const source = normalizePlotSource(props);
    const layout = props.lowerOptions?.layout;
    const width = source.width ?? layout?.width;
    const height = source.height ?? layout?.height;
    const spec =
      width === source.width && height === source.height
        ? source
        : {
            ...source,
            ...(width === undefined ? {} : { width }),
            ...(height === undefined ? {} : { height }),
          };
    const node = wrapPlotPanel(spec, props.panel);
    const { preparedData, datasets, lowerOptions } = props;
    return {
      node,
      providerDependencies: createPlotProviderContribution(datasets ?? {}, lowerOptions),
      ...(preparedData === undefined
        ? {}
        : { runtimeInputs: [{ path: node === spec ? [] : ['children', 0], input: preparedData }] }),
    };
  },
} satisfies InputEmbedAdapter<InputPlotEmbed>;
