/** Scope 整体复用流程图的双语标签 */
export const scopeReuseFlowI18n = {
  zh: {
    checkResolve: ['进入前比对 resolve', 'own · inheritedStyle · 无旧诊断'],
    runResolve: ['重算 Scope 继承', 'resolveScope · retainCanonicalScope'],
    visitChildren: ['遍历子项收集布局', '下发继承与变换 → layouts'],
    checkCompile: ['返回后比对 compile', 'props · layouts · clip · refs'],
    fullReuse: ['整体短路返回', 'restoreWeaveResources · reused'],
    sliceCompile: ['独立切片与增量包络', 'layout · emit.clip · O(k) envelope'],
    changed: '变化',
    hit: '命中',
    miss: '未命中',
  },
  en: {
    checkResolve: ['Pre-child resolve check', 'own · inheritedStyle · 0 diagnostics'],
    runResolve: ['Recompute inheritance', 'resolveScope · retainCanonicalScope'],
    visitChildren: ['Visit children & gather', 'pass inheritance/transforms → layouts'],
    checkCompile: ['Post-child compile check', 'props · layouts · clip · refs'],
    fullReuse: ['Full short-circuit', 'restoreWeaveResources · reused'],
    sliceCompile: ['Partial slices & envelope', 'layout · emit.clip · O(k) envelope'],
    changed: 'Changed',
    hit: 'Hit',
    miss: 'Miss',
  },
} as const;
