import type { Lang } from '@/i18n';

/** 测量、主轴冻结与交叉轴放置流程图的双语文案 */
export const measurementFlowI18n = {
  zh: {
    probe: ['初始测量', 'minimum / natural'],
    freeze: ['冻结主轴槽位', '逐行求解并锁定'],
    flexRules: ['主轴规则', 'basis / grow / shrink / min / max'],
    exact: ['精确重测', '按 exact 主轴槽位'],
    place: ['交叉轴放置', '确定行高与平移'],
    crossMetrics: ['换行与对齐', '文本高度 / 基线 / alignItems'],
  },
  en: {
    probe: ['Initial probe', 'minimum / natural'],
    freeze: ['Freeze main slots', 'Solve and lock per line'],
    flexRules: ['Main-axis rules', 'basis / grow / shrink / min / max'],
    exact: ['Exact remeasure', 'With fixed main slot'],
    place: ['Cross placement', 'Line height & translation'],
    crossMetrics: ['Wrap & alignment', 'Wrapped height / baseline'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
