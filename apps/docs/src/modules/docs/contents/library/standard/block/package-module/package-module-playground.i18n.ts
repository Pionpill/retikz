import type { Lang } from '@/i18n';

export const packageModulePlaygroundI18n = {
  zh: {
    title: 'Package / Module 配置',
    showDependencies: '显示包 dependencies',
    showInternals: '显示模块 internals',
    fieldDirection: '键值行方向',
    row: '左右两列 (row)',
    column: '上下排布 (column)',
    hideTitles: '隐藏全部分区标题',
    presetCompact: '精简卡片（无标题 / 上下排布）',
  },
  en: {
    title: 'Package / Module options',
    showDependencies: 'Show package dependencies',
    showInternals: 'Show module internals',
    fieldDirection: 'Entry direction',
    row: 'Row (two columns)',
    column: 'Column (stacked)',
    hideTitles: 'Hide all section titles',
    presetCompact: 'Compact (hidden titles / column)',
  },
} as const satisfies Record<Lang, Record<string, string>>;
