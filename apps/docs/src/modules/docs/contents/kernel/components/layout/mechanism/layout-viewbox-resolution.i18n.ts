import type { Lang } from '@/i18n';

export const layoutViewboxResolutionI18n = {
  zh: {
    select: ['已确定的视窗', '200 × 100'],
    range: ['计算宽高比', '200 / 100 = 2'],
    sizing: ['单轴显式输入', 'width = 400'],
    display: ['补齐显示高度', '400 / 2 = 200'],
  },
  en: {
    select: ['Resolved viewport', '200 × 100'],
    range: ['Compute ratio', '200 / 100 = 2'],
    sizing: ['Single-axis input', 'width = 400'],
    display: ['Derive display height', '400 / 2 = 200'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
