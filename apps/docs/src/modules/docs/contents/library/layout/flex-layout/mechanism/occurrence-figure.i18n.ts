import type { Lang } from '@/i18n';

/** 嵌套布局 occurrence 与独立产物图双语文案 */
export const occurrenceFigureI18n = {
  zh: {
    outerDesc: '同一次 Core 编译',
    slot0Val: '内层 FlexLayout #1',
    slot1Val: '内层 FlexLayout #2',
    inner1Name: 'Inner FlexLayout #1',
    inner1Desc: '局部 key 空间相互隔离',
    inner2Name: 'Inner FlexLayout #2',
    inner2Desc: '局部 key 空间相互隔离',
    art1Desc: '按 occurrence #1 索引',
    art2Desc: '按 occurrence #2 索引',
    occ1: 'occurrence #1（读图编号）',
    occ2: 'occurrence #2（读图编号）',
    publish: '发布',
  },
  en: {
    outerDesc: 'Single Core compilation',
    slot0Val: 'Inner FlexLayout #1',
    slot1Val: 'Inner FlexLayout #2',
    inner1Name: 'Inner FlexLayout #1',
    inner1Desc: 'Isolated local key space',
    inner2Name: 'Inner FlexLayout #2',
    inner2Desc: 'Isolated local key space',
    art1Desc: 'Indexed by occurrence #1',
    art2Desc: 'Indexed by occurrence #2',
    occ1: 'occurrence #1 (reading aid)',
    occ2: 'occurrence #2 (reading aid)',
    publish: 'publishes',
  },
} as const satisfies Record<Lang, Record<string, string>>;
