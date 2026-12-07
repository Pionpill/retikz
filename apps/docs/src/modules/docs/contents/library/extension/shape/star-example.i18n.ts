import type { Lang } from '@/i18n';

/** Star 形状面板的双语文案 */
export const starExampleI18n = {
  zh: {
    title: '星形',
    points: '尖角数量',
    innerRadius: '内半径',
    outerRadius: '外半径',
    rotate: '旋转',
    cornerRadius: '圆角',
  },
  en: {
    title: 'Star',
    points: 'Point count',
    innerRadius: 'Inner radius',
    outerRadius: 'Outer radius',
    rotate: 'Rotation',
    cornerRadius: 'Corner radius',
  },
} satisfies Record<Lang, Record<string, string>>;
