import type { Lang } from '@/i18n';

/** GridLayout 最终候选回放与产物发布流程图双语文案 */
export const outputFlowI18n = {
  zh: {
    frozenTracks: ['冻结行列轨道', '列与行物理坐标'],
    finalProbe: ['筛选最终候选', '精确或有界终测'],
    discardedProbes: ['舍弃前期试测候选', '不进入最终 Scene'],
    alignReplay: ['对齐与回放', '仅回放选中候选结果'],
    placementRules: ['对齐与裁切规则', 'alignment / margin / overflow'],
    publish: ['发布 Scene + Artifact', '附带 occurrence 身份'],
  },
  en: {
    frozenTracks: ['Freeze tracks', 'Column & row positions'],
    finalProbe: ['Select final candidate', 'Exact or bounded probe'],
    discardedProbes: ['Drop trial probes', 'Never enter the Scene'],
    alignReplay: ['Align & replay', 'Selected candidate only'],
    placementRules: ['Placement & clipping', 'alignment / margin / overflow'],
    publish: ['Publish Scene + Artifact', 'With occurrence identity'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
