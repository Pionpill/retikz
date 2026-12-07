/** Coordinate 整体复用流程图的双语标签 */
export const coordinateReuseFlowI18n = {
  zh: {
    input: ['Coordinate 输入与上下文', 'child · nodeDistance'],
    checkResolve: ['比对 resolve 缓存', '无旧诊断 · child · nodeDistance'],
    runResolve: ['重算 resolve', 'resolveCoordinate'],
    checkCompile: ['比对 compile 缓存', 'canon · scopeChain · refs'],
    fullReuse: ['整体短路返回', 'restoreWeaveResources · reused'],
    runCompile: ['重算 compile 并录引用', 'compileCoordinate · observeReferences'],
    changed: '变化',
    hit: '命中',
    miss: '未命中',
  },
  en: {
    input: ['Coordinate input & ctx', 'child · nodeDistance'],
    checkResolve: ['Check resolve cache', '0 diagnostics · child · nodeDistance'],
    runResolve: ['Recompute resolve', 'resolveCoordinate'],
    checkCompile: ['Check compile cache', 'canon · scopeChain · refs'],
    fullReuse: ['Full short-circuit', 'restoreWeaveResources · reused'],
    runCompile: ['Recompute & record reads', 'compileCoordinate · observeReferences'],
    changed: 'Changed',
    hit: 'Hit',
    miss: 'Miss',
  },
} as const;

