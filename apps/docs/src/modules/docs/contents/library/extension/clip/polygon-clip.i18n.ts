import type { Lang } from '@/i18n';

/** 多边形裁剪面板的双语文案 */
export const polygonClipI18n = {
  zh: {
    title: '多边形裁剪',
    top: '顶部顶点',
    right: '右下顶点',
    left: '左下顶点',
  },
  en: {
    title: 'Polygon clip',
    top: 'Top vertex',
    right: 'Bottom-right vertex',
    left: 'Bottom-left vertex',
  },
} satisfies Record<Lang, Record<string, string>>;
