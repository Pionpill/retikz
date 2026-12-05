import type { Lang } from '@/i18n';

export const compositePatchesI18n = {
  zh: {
    baseTitle: '已提交基线输出（按 key 寻址）',
    patchTitle: '本轮返回 patches（canPatch === true）',
    nextTitle: '候选输出（全成功才提交）',
    apply: '顺序应用',
  },
  en: {
    baseTitle: 'Committed baseline output (addressed by key)',
    patchTitle: 'Returned patches (canPatch === true)',
    nextTitle: 'Candidate output (atomic commit)',
    apply: 'apply in order',
  },
} as const satisfies Record<Lang, Record<string, string>>;
