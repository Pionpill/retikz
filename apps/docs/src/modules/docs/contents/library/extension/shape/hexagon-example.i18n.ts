import type { Lang } from '@/i18n';

/** 长六边形面板的双语文案 */
export const hexagonExampleI18n = {
  zh: {
    title: '长六边形',
    shoulderDepth: '肩深',
    cornerRadius: '圆角',
  },
  en: {
    title: 'Elongated hexagon',
    shoulderDepth: 'Shoulder depth',
    cornerRadius: 'Corner radius',
  },
} satisfies Record<Lang, Record<string, string>>;
