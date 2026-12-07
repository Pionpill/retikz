import type { Lang } from '@/i18n';

/** Contour 形状面板的双语文案 */
export const contourExampleI18n = {
  zh: {
    title: '任意轮廓',
    preset: '顶点预设',
    tag: '标签',
    shield: '盾牌',
    notch: '缺口',
    cornerRadius: '圆角',
  },
  en: {
    title: 'Contour',
    preset: 'Vertex preset',
    tag: 'Tag',
    shield: 'Shield',
    notch: 'Notched',
    cornerRadius: 'Corner radius',
  },
} satisfies Record<Lang, Record<string, string>>;
