import type { Lang } from '@/i18n';

export const classInstancePlaygroundI18n = {
  zh: {
    title: 'Class / Instance 配置',
    visibility: '可见性前缀',
    visAuto: '自动（含非 public 时显示）',
    visShow: '强制显示 (+ / # / -)',
    visHide: '隐藏前缀',
    showStatic: '显示静态成员分区',
    methodsDirection: '方法分区方向',
    column: '上下排布 (column，默认)',
    row: '左右两列 (row)',
    showClassName: '实例标题附带类名',
    presetCompact: '行内方法 + 无前缀',
  },
  en: {
    title: 'Class / Instance options',
    visibility: 'Visibility markers',
    visAuto: 'Auto (when non-public exists)',
    visShow: 'Force show (+ / # / -)',
    visHide: 'Hide markers',
    showStatic: 'Show static member sections',
    methodsDirection: 'Methods direction',
    column: 'Column (stacked, default)',
    row: 'Row (two columns)',
    showClassName: 'Show className on instance',
    presetCompact: 'Row methods + hidden markers',
  },
} as const satisfies Record<Lang, Record<string, string>>;
