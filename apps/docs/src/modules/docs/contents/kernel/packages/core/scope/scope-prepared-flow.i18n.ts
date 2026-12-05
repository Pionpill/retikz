import type { Lang } from '@/i18n';

export type ScopePreparedFlowCopy = {
  entry: readonly [string, string];
  hitLayoutAll: readonly [string, string];
  layoutGroup: string;
  hitPrep: readonly [string, string];
  hitEnv: readonly [string, string];
  hitPlace: readonly [string, string];
  layoutOverall: readonly [string, string];
  hitEmitAll: readonly [string, string];
  emitGroup: string;
  hitClip: readonly [string, string];
  hitGroup: readonly [string, string];
  output: readonly [string, string];
};

export const scopePreparedFlowI18n: Record<Lang, ScopePreparedFlowCopy> = {
  zh: {
    entry: ['compileScope', 'canon · ctx · prepared?'],
    hitLayoutAll: ['命中 layout.overall', '跳过全部包络与放置'],
    layoutGroup: 'layoutScope 局部切片命中',
    hitPrep: ['preparation', '复用位置目标与初步变换'],
    hitEnv: ['envelope', '跳过子布局包络聚合'],
    hitPlace: ['placement', '跳过最终变换并省 prep'],
    layoutOverall: ['layout.overall', 'CompiledScopeLayout'],
    hitEmitAll: ['命中 emit.overall', '跳过裁剪登记与分组组装'],
    emitGroup: 'emitScope 局部切片命中',
    hitClip: ['clip', '跳过裁剪登记 · {} 亦有效'],
    hitGroup: ['GroupPrimitive 组装', 'id · meta · transforms · animations'],
    output: ['CompiledScope', '双 overall 仅余透传字段'],
  },
  en: {
    entry: ['compileScope', 'canon · ctx · prepared?'],
    hitLayoutAll: ['layout.overall hit', 'Skip all envelope & placement'],
    layoutGroup: 'layoutScope partial slice hits',
    hitPrep: ['preparation', 'Reuse targets & prelim transforms'],
    hitEnv: ['envelope', 'Skip child envelope aggregation'],
    hitPlace: ['placement', 'Skip final transforms & prep'],
    layoutOverall: ['layout.overall', 'CompiledScopeLayout'],
    hitEmitAll: ['emit.overall hit', 'Skip clip & group assembly'],
    emitGroup: 'emitScope partial slice hits',
    hitClip: ['clip', 'Skip clip register · {} valid'],
    hitGroup: ['GroupPrimitive assembly', 'id · meta · transforms · animations'],
    output: ['CompiledScope', 'Dual overall leaves passthrough'],
  },
};
