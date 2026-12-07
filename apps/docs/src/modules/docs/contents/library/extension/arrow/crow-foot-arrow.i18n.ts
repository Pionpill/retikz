import type { Lang } from '@/i18n';

/** CrowFoot 端点面板的双语文案 */
export const crowFootArrowI18n = {
  zh: {
    title: 'CrowFoot 端点',
    length: '长度',
    width: '宽度',
    strokeWidth: '描边宽度',
    color: '颜色',
  },
  en: {
    title: 'CrowFoot endpoint',
    length: 'Length',
    width: 'Width',
    strokeWidth: 'Stroke width',
    color: 'Color',
  },
} satisfies Record<Lang, Record<string, string>>;
