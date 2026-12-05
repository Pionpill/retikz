import type { Lang } from '@/i18n';

export type ScopeCompileFlowCopy = {
  layoutGroup: string;
  emitGroup: string;
  prep: readonly [string, string];
  envelope: readonly [string, string];
  placement: readonly [string, string];
  prepLayout: readonly [string, string];
  layoutOverall: readonly [string, string];
  clip: readonly [string, string];
  groupProps: readonly [string, string];
  prepEmit: readonly [string, string];
  emitOverall: readonly [string, string];
};

export const scopeCompileFlowI18n: Record<Lang, ScopeCompileFlowCopy> = {
  zh: {
    layoutGroup: 'layoutScope（包络与两段放置）',
    emitGroup: 'emitScope（裁剪登记与分组属性）',
    prep: ['preparation · 初步变换', '冻结不依赖包络的目标与变换'],
    envelope: ['envelope · 子布局包络', '矩形极值或最小包围圆'],
    placement: ['placement · 最终数值变换', '求值包络 pivot 与 selfAnchor'],
    prepLayout: ['prepared.layout', 'overall 跳过或逐项命中切片'],
    layoutOverall: ['layout.overall', 'CompiledScopeLayout'],
    clip: ['clip · 裁剪资源登记', 'resolvedClipPath 优先于 canon.clip'],
    groupProps: ['组装分组属性', '无 children 的 GroupPrimitive 属性'],
    prepEmit: ['prepared.emit', 'overall 跳过或命中 clip 切片'],
    emitOverall: ['emit.overall', 'Omit<GroupPrimitive, children>'],
  },
  en: {
    layoutGroup: 'layoutScope (envelope & placement)',
    emitGroup: 'emitScope (clip & group attrs)',
    prep: ['preparation · pre-transforms', 'Freeze envelope-free targets'],
    envelope: ['envelope · child bounds', 'Rect extremes or min circle'],
    placement: ['placement · numeric transforms', 'Resolve pivot & selfAnchor'],
    prepLayout: ['prepared.layout', 'Skip all or hit per slice'],
    layoutOverall: ['layout.overall', 'CompiledScopeLayout'],
    clip: ['clip · resource register', 'resolvedClipPath over canon.clip'],
    groupProps: ['Assemble group attrs', 'Child-free GroupPrimitive props'],
    prepEmit: ['prepared.emit', 'Skip all or hit clip slice'],
    emitOverall: ['emit.overall', 'Omit<GroupPrimitive, children>'],
  },
};
