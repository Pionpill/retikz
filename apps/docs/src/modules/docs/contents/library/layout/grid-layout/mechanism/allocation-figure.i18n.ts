import type { Lang } from '@/i18n';

/** GridLayout 物理 x→y 单向轨道求解流程图双语文案 */
export const allocationFigureI18n = {
  zh: {
    measureX: ['横向最小 / 自然测量', '收集列轨道内容贡献'],
    freezeColumns: ['冻结列轨道宽度', '锁定后不再逆向回改'],
    columnsInput: ['columns 轨道定义', 'fixed / content / fraction / minmax'],
    remeasureY: ['按列宽重测行高', '以冻结列宽作为约束'],
    solveRows: ['求解行轨道', '确定每行物理高度'],
    rowsInput: ['rows & 文字折行高度', '行轨道定义与重测结果'],
  },
  en: {
    measureX: ['Measure x min / natural', 'Collect column demand'],
    freezeColumns: ['Freeze column widths', 'Locked before row pass'],
    columnsInput: ['columns definitions', 'fixed / content / fraction / minmax'],
    remeasureY: ['Remeasure row heights', 'Constrained by columns'],
    solveRows: ['Solve row tracks', 'Resolve physical heights'],
    rowsInput: ['rows & wrapped height', 'Row tracks & remeasured y'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
