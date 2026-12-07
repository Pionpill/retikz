import type { Lang } from '@/i18n';

/** 圆形与椭圆裁剪面板的双语文案 */
export const circleEllipseClipI18n = {
  zh: {
    title: '圆 / 椭圆',
    circleSection: '圆形参数',
    circleRadius: '半径',
    ellipseSection: '椭圆参数',
    ellipseRadiusX: '横向半径',
    ellipseRadiusY: '纵向半径',
  },
  en: {
    title: 'Circle / ellipse',
    circleSection: 'Circle parameters',
    circleRadius: 'Radius',
    ellipseSection: 'Ellipse parameters',
    ellipseRadiusX: 'Horizontal radius',
    ellipseRadiusY: 'Vertical radius',
  },
} satisfies Record<Lang, Record<string, string>>;
