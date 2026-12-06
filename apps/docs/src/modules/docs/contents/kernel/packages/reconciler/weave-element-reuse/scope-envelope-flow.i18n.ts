/** Scope 继承复用与增量矩形包络流程图的双语标签 */
export const scopeEnvelopeFlowI18n = {
  zh: {
    resolve: ['前置继承复用', 'resolveWeaveScope'],
    check: ['增量包络判定', 'updateWeaveScopeEnvelope'],
    fast: ['O(k) 局部合并快路径', '旧边界严格在内且新边界不贴边'],
    fallback: ['安全回退全量重算', '子项数变化 / 曾支撑外边 / 贴边'],
    compile: ['Scope 布局与裁剪复用', 'executeWeaveScope (layout · clip)'],
  },
  en: {
    resolve: ['Pre-child inheritance reuse', 'resolveWeaveScope'],
    check: ['Incremental envelope check', 'updateWeaveScopeEnvelope'],
    fast: ['O(k) local merge fast path', 'Strictly interior & no edge ties'],
    fallback: ['Safe full recomputation', 'Count changed / edge support / tie'],
    compile: ['Reuse Scope layout & clip', 'executeWeaveScope (layout · clip)'],
  },
} as const;
