/** Path 整体复用流程图的双语标签 */
export const pathReuseFlowI18n = {
  zh: {
    input: ['Path 输入与窄上下文', 'pending.path · pathDefaults · mode'],
    checkResolve: ['比对 resolve 缓存', '无旧诊断 · path · pathDefaults'],
    runResolve: ['重算 resolve', 'resolvePath · retainPathResolution'],
    checkCompile: ['比对 compile / 折线快路径', 'canon · scopeChain · isLocalPolyline'],
    fullReuse: ['整体短路返回', 'restoreWeaveResources · reused'],
    prepareCompile: ['四层 prepare 切片复用', 'targets → geometry → labels → body'],
    changed: '变化',
    hit: '命中',
    miss: '未命中',
  },
  en: {
    input: ['Path input & narrow ctx', 'pending.path · pathDefaults · mode'],
    checkResolve: ['Check resolve cache', '0 diagnostics · path · pathDefaults'],
    runResolve: ['Recompute resolve', 'resolvePath · retainPathResolution'],
    checkCompile: ['Check compile / polyline path', 'canon · scopeChain · isLocalPolyline'],
    fullReuse: ['Full short-circuit', 'restoreWeaveResources · reused'],
    prepareCompile: ['4-layer prepare slices', 'targets → geometry → labels → body'],
    changed: 'Changed',
    hit: 'Hit',
    miss: 'Miss',
  },
} as const;
