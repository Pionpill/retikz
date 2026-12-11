import type { Lang } from '@/i18n';

export const layoutNestedI18n = {
  zh: {
    header: '布局容器可以递归组合',
    gridCell: '网格单元',
    overlay: '叠加层',
  },
  en: {
    header: 'Layout containers compose recursively',
    gridCell: 'Grid cell',
    overlay: 'Overlay',
  },
} as const satisfies Record<Lang, Record<string, string>>;
