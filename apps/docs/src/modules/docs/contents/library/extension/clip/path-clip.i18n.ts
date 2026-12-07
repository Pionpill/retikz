import type { Lang } from '@/i18n';

/** 路径裁剪面板的双语文案 */
export const pathClipI18n = {
  zh: {
    title: '路径裁剪',
    coordsSection: '命令坐标',
    tipX: '箭头尖端',
    notchX: '尾部凹口',
    halfHeight: '轮廓半高',
    holeSize: '中心孔径',
    fillRuleSection: '填充规则',
    fillRule: '规则',
    nonzero: '非零环绕',
    evenodd: '奇偶规则',
  },
  en: {
    title: 'Path clip',
    coordsSection: 'Command coordinates',
    tipX: 'Arrow tip',
    notchX: 'Tail notch',
    halfHeight: 'Outline half-height',
    holeSize: 'Center hole size',
    fillRuleSection: 'Fill rule',
    fillRule: 'Rule',
    nonzero: 'Nonzero',
    evenodd: 'Even-odd',
  },
} satisfies Record<Lang, Record<string, string>>;
