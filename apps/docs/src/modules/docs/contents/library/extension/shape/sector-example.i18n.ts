import type { Lang } from '@/i18n';

/** Sector 形状面板的双语文案 */
export const sectorExampleI18n = {
  zh: {
    title: '扇形',
    innerRadius: '内半径',
    outerRadius: '外半径',
    startAngle: '起始角',
    endAngle: '结束角',
    cornerRadius: '圆角',
  },
  en: {
    title: 'Sector',
    innerRadius: 'Inner radius',
    outerRadius: 'Outer radius',
    startAngle: 'Start angle',
    endAngle: 'End angle',
    cornerRadius: 'Corner radius',
  },
} satisfies Record<Lang, Record<string, string>>;
