import type { Lang } from '@/i18n';

/** 组合裁剪面板的双语文案 */
export const compoundClipI18n = {
  zh: {
    title: '组合裁剪',
    childSection: '子区域参数',
    radius: '圆形半径',
    offset: '中心间距',
    compoundSection: '组合参数',
    fillRule: '填充规则',
    nonzero: '并合区域',
    evenodd: '排除重叠区',
  },
  en: {
    title: 'Compound clip',
    childSection: 'Child-region parameters',
    radius: 'Circle radius',
    offset: 'Center distance',
    compoundSection: 'Compound parameters',
    fillRule: 'Fill rule',
    nonzero: 'Union-like region',
    evenodd: 'Exclude overlap',
  },
} satisfies Record<Lang, Record<string, string>>;
