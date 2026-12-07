import type { Lang } from '@/i18n';

/** Cylinder 形状面板的双语文案 */
export const cylinderExampleI18n = {
  zh: {
    title: '圆柱形',
    axis: '主轴',
    vertical: '垂直',
    horizontal: '水平',
    capDepth: '端盖深度',
  },
  en: {
    title: 'Cylinder',
    axis: 'Main axis',
    vertical: 'Vertical',
    horizontal: 'Horizontal',
    capDepth: 'Cap depth',
  },
} satisfies Record<Lang, Record<string, string>>;
