import type { Lang } from '@/i18n';

/** 数据变换前后表结构对照图的双语文案 */
export const dataTransformShapeI18n: Record<
  Lang,
  Readonly<{
    sourceTitle: string;
    resultTitle: string;
    east: string;
    west: string;
  }>
> = {
  zh: {
    sourceTitle: '规范化明细 · 4 × 3',
    resultTitle: '分组汇总 · 2 × 3',
    east: '东部',
    west: '西部',
  },
  en: {
    sourceTitle: 'Canonical detail · 4 × 3',
    resultTitle: 'Grouped summary · 2 × 3',
    east: 'East',
    west: 'West',
  },
};
