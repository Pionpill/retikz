import type { Lang } from '@/i18n';

/** ScopeTransformComposer 类与合成结果 Block 图的双语文本 */
export const transformComposerI18n = {
  zh: {
    composerDesc: '无当前态的变换链组合与缓存器（Chain = ReadonlyArray<Transform>）',
    composedDesc: '按链数组身份缓存的正逆矩阵与累计旋转缩放',
  },
  en: {
    composerDesc: 'Stateless transform-chain composer & cache (Chain = ReadonlyArray<Transform>)',
    composedDesc: 'Cached forward/inverse matrices and accumulated rotation & scale',
  },
} as const satisfies Record<Lang, Record<string, string>>;
