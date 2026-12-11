import type { Lang } from '@/i18n';

export const arcSectorLoweringFlowI18n = {
  zh: {
    props: ['Arc / Sector IR', 'center · radius · angles'],
    select: ['角度解析与分流', '补全第三角并判别形态'],
    open: ['开放 Arc', 'move → arc'],
    closed: ['闭合 Arc / 实心 Sector', 'move → circlePath | ellipsePath'],
    hollow: ['空心 Sector', '外弧 → 径向边 → 反向内弧 → 闭合'],
    edgeOpen: 'open',
    edgeClosed: '闭合 / 实心',
    edgeHollow: 'innerRadius',
  },
  en: {
    props: ['Arc / Sector IR', 'center · radius · angles'],
    select: ['Resolve angles', 'derive 3rd angle & branch'],
    open: ['Open Arc', 'move → arc'],
    closed: ['Closed Arc / Solid Sector', 'move → circlePath | ellipsePath'],
    hollow: ['Hollow Sector', 'outer arc → line → inner arc → close'],
    edgeOpen: 'open',
    edgeClosed: 'closed / solid',
    edgeHollow: 'innerRadius',
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
