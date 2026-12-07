import type { Lang } from '@/i18n';

/** Trapezoid 形状面板的双语文案 */
export const trapezoidExampleI18n = {
  zh: {
    title: '梯形',
    shortSide: '短边方向',
    top: '上',
    right: '右',
    bottom: '下',
    left: '左',
    shortSideRatio: '短边比例',
    cornerRadius: '圆角',
  },
  en: {
    title: 'Trapezoid',
    shortSide: 'Short side',
    top: 'Top',
    right: 'Right',
    bottom: 'Bottom',
    left: 'Left',
    shortSideRatio: 'Short-side ratio',
    cornerRadius: 'Corner radius',
  },
} satisfies Record<Lang, Record<string, string>>;
