import type { Lang } from '@/i18n';

/** GridLayout 跨列连续槽位示意图双语文案 */
export const spanFigureI18n = {
  zh: {
    col0Dim: '列 0 · 100',
    gapDim: 'gap 12',
    col1Dim: '列 1 · 140',
    row0: '行 0',
    row1: '行 1',
    spanSlot: '跨两列槽位（含内部 gap）',
    spanChild: '子项 · span = 2',
    spanTotal: '连续槽位宽度：100 + 12 + 140 = 252',
    cell0: '列 0 独立槽位',
    cell1: '列 1 独立槽位',
    note: '跨列槽位不合并轨道；下一行仍保留列 0 与列 1 各自独立的边界',
  },
  en: {
    col0Dim: 'col 0 · 100',
    gapDim: 'gap 12',
    col1Dim: 'col 1 · 140',
    row0: 'Row 0',
    row1: 'Row 1',
    spanSlot: 'Spanning slot (includes internal gap)',
    spanChild: 'Item · span = 2',
    spanTotal: 'Continuous slot width: 100 + 12 + 140 = 252',
    cell0: 'Col 0 slot',
    cell1: 'Col 1 slot',
    note: 'Spanning does not merge tracks; Row 1 keeps independent boundaries for col 0 and col 1',
  },
} as const satisfies Record<Lang, Record<string, string>>;
