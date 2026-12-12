import type { IRChartPresentation, IRChartPresentationRegion } from '@retikz/chart';

import type { InputChartPresentation, InputChartPresentationRegion } from './types';

/**
 * 将 Vanilla 展示区域简写（`title`、`subtitle`、`note`、`source`）归一化为正式的 `IRChartPresentation` 对象
 * @param input 展示区域四个固定槽位的文本简写或完整区域配置
 * @param existing 可选的已有展示区域配置，作为合并基线
 * @returns 至少存在一个槽位时返回合并后的 `IRChartPresentation`，全部为空时返回 `undefined`
 */
export const normalizeChartPresentation = (
  input: InputChartPresentation,
  existing: IRChartPresentation | undefined = undefined,
): IRChartPresentation | undefined => {
  // 将字符串或文本块简写包装为正式展示区域对象
  const presentationRegionOf = (region: InputChartPresentationRegion): IRChartPresentationRegion =>
    typeof region === 'string' || Array.isArray(region) ? { text: region } : region;

  const presentation: IRChartPresentation = {
    ...(existing?.title === undefined ? {} : { title: existing.title }),
    ...(existing?.subtitle === undefined ? {} : { subtitle: existing.subtitle }),
    ...(existing?.note === undefined ? {} : { note: existing.note }),
    ...(existing?.source === undefined ? {} : { source: existing.source }),
    ...(input.title === undefined ? {} : { title: presentationRegionOf(input.title) }),
    ...(input.subtitle === undefined ? {} : { subtitle: presentationRegionOf(input.subtitle) }),
    ...(input.note === undefined ? {} : { note: presentationRegionOf(input.note) }),
    ...(input.source === undefined ? {} : { source: presentationRegionOf(input.source) }),
  };
  return Object.keys(presentation).length === 0 ? undefined : presentation;
};
