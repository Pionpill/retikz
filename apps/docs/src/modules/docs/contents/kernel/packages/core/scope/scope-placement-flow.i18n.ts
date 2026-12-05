import type { Lang } from '@/i18n';

export type ScopePlacementFlowCopy = {
  prep: readonly [string, string];
  pivotNote: readonly [string, string];
  subtree: readonly [string, string];
  envelope: readonly [string, string];
  hitPlace: readonly [string, string];
  place: readonly [string, string];
  output: readonly [string, string];
};

export const scopePlacementFlowI18n: Record<Lang, ScopePlacementFlowCopy> = {
  zh: {
    prep: ['1. prepareScopePlacement', '子树前冻结不依赖包络变换'],
    pivotNote: ['含包络锚点 pivot', '暂不降级 · 延后到第 4 步'],
    subtree: ['2. 遍历子树', 'Reconciler 收集 layouts[]'],
    envelope: ['3. 聚合包络', 'layoutScopeEnvelope'],
    hitPlace: ['命中 prepared.layout.placement', '直接复用最终变换链'],
    place: ['4. lowerScopePlacement', '求 pivot 与 selfAnchor 对齐'],
    output: ['transforms[]', '最终数值变换链'],
  },
  en: {
    prep: ['1. prepareScopePlacement', 'Freeze envelope-free transforms'],
    pivotNote: ['Envelope-anchored pivot', 'Deferred until step 4'],
    subtree: ['2. Walk subtree', 'Reconciler collects layouts[]'],
    envelope: ['3. Build envelope', 'layoutScopeEnvelope'],
    hitPlace: ['prepared.layout.placement hit', 'Reuse final transform chain'],
    place: ['4. lowerScopePlacement', 'Resolve pivot & selfAnchor'],
    output: ['transforms[]', 'Final numeric transforms'],
  },
};
