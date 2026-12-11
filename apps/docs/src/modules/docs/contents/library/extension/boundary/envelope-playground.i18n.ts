import type { Lang } from '@/i18n';

export const envelopePlaygroundI18n = {
  zh: {
    title: '包络连接面参数',
    type: '连接面类型',
    capsule: 'capsule（胶囊包络）',
    roundedRect: 'roundedRect（圆角矩形）',
    fit: '贴合模式 (fit)',
    tight: 'tight（内接短轴半圆）',
    bounds: 'bounds（外接包住四角）',
    radius: '圆角半径 (radius)',
    gap: '外扩间隙 (gap)',
    presetRounded: '圆角矩形',
  },
  en: {
    title: 'Envelope parameters',
    type: 'Boundary type',
    capsule: 'capsule (stadium envelope)',
    roundedRect: 'roundedRect (rounded box)',
    fit: 'Fit mode (fit)',
    tight: 'tight (inscribed semicircle)',
    bounds: 'bounds (encloses corners)',
    radius: 'Corner radius (radius)',
    gap: 'Outer gap (gap)',
    presetRounded: 'Rounded rect',
  },
} satisfies Record<Lang, Record<string, string>>;
