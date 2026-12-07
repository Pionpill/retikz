import type { Lang } from '@/i18n';

/** Parallelogram 形状面板的双语文案 */
export const parallelogramExampleI18n = {
  zh: {
    title: '平行四边形',
    direction: '倾斜方向',
    left: '向左',
    right: '向右',
    angle: '斜边角度',
    cornerRadius: '圆角',
  },
  en: {
    title: 'Parallelogram',
    direction: 'Slant direction',
    left: 'Left',
    right: 'Right',
    angle: 'Side angle',
    cornerRadius: 'Corner radius',
  },
} satisfies Record<Lang, Record<string, string>>;
