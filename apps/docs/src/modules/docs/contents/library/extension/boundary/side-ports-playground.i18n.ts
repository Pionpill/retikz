import type { Lang } from '@/i18n';

export const sidePortsPlaygroundI18n = {
  zh: {
    title: 'sidePorts 参数',
    count: '每边槽位数 (count)',
    sides: '允许边集合 (sides)',
    all: '四边（top/right/bottom/left）',
    horizontal: '左右边（left/right）',
    vertical: '上下边（top/bottom）',
    gap: '外扩间隙 (gap)',
    presetAll: '四边 3 槽',
  },
  en: {
    title: 'sidePorts parameters',
    count: 'Slots per side (count)',
    sides: 'Enabled sides (sides)',
    all: 'All sides (top/right/bottom/left)',
    horizontal: 'Horizontal (left/right)',
    vertical: 'Vertical (top/bottom)',
    gap: 'Outer gap (gap)',
    presetAll: 'All sides × 3',
  },
} satisfies Record<Lang, Record<string, string>>;
