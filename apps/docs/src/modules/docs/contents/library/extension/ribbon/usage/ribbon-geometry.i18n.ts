import type { Lang } from '@/i18n';

/** Ribbon 宽度面板的双语文案 */
export const ribbonGeometryI18n = {
  zh: {
    title: 'Ribbon 宽度',
    model: '模型',
    fixed: '固定宽度 (fixed)',
    taper: '起止宽度 (taper)',
    stops: '宽度 stops',
    profile: 'bulge profile',
    fixedWidth: '宽度',
    startWidth: '起点宽度',
    endWidth: '终点宽度',
    middleWidth: '中段宽度',
    peakWidth: '峰值宽度',
    interpolation: '插值',
  },
  en: {
    title: 'Ribbon widths',
    model: 'Model',
    fixed: 'Fixed width (fixed)',
    taper: 'Endpoint widths (taper)',
    stops: 'Width stops',
    profile: 'Bulge profile',
    fixedWidth: 'Width',
    startWidth: 'Start width',
    endWidth: 'End width',
    middleWidth: 'Middle width',
    peakWidth: 'Peak width',
    interpolation: 'Interpolation',
  },
} satisfies Record<Lang, Record<string, string>>;
