import type { IRChild } from '@retikz/core';

import type { InputChartPanel } from './types';

/**
 * 当传入了非空的 `panel` 配置时，用 Core `scope` 节点包裹图表子元素
 * @param chart 待包裹的图表 IR 节点
 * @param panel 可选的外层面板配置（位置、变换、层级、裁剪与主题）
 * @returns 配置有效时返回包裹后的 `scope` 节点，否则原样返回 `chart`
 */
export const wrapChartPanel = (chart: IRChild, panel: InputChartPanel | undefined): IRChild => {
  if (panel === undefined) return chart;

  const { position, transforms, zIndex, clip, theme } = panel;
  if (
    transforms === undefined &&
    position === undefined &&
    zIndex === undefined &&
    clip === undefined &&
    theme === undefined
  ) {
    return chart;
  }

  return {
    type: 'scope',
    ...(transforms === undefined ? {} : { transforms: [...transforms] }),
    ...(position === undefined ? {} : { position }),
    ...(zIndex === undefined ? {} : { zIndex }),
    ...(clip === undefined ? {} : { clip }),
    ...(theme === undefined ? {} : { theme }),
    children: [chart],
  };
};
