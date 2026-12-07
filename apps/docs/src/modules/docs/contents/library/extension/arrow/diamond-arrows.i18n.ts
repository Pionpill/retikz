import type { Lang } from '@/i18n';

/** 菱形箭头面板的双语文案 */
export const diamondArrowsI18n = {
  zh: {
    title: '菱形箭头',
    color: '颜色',
    scale: '缩放',
    strokeWidth: '空心描边',
  },
  en: {
    title: 'Diamond arrows',
    color: 'Color',
    scale: 'Scale',
    strokeWidth: 'Hollow stroke',
  },
} satisfies Record<Lang, Record<string, string>>;
