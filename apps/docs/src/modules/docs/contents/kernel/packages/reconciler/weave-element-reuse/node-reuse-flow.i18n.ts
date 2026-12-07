/** Node 整体复用流程图的双语标签 */
export const nodeReuseFlowI18n = {
  zh: {
    input: ['Node 输入与窄上下文', 'child · nodeDefaults · mode'],
    checkResolve: ['比对 resolve 缓存', '无旧诊断 · input · defaults'],
    runResolve: ['重算 resolve', 'resolveNode · keepLabels · retain'],
    checkCompile: ['比对 compile 缓存', 'canon · scopeChain/字面量 · refs'],
    fullReuse: ['整体短路返回', 'restoreWeaveResources · reused'],
    prepareCompile: ['prepare 缓存部分复用', 'compileWeaveNode · Prepared*'],
    changed: '变化',
    hit: '命中',
    miss: '未命中',
  },
  en: {
    input: ['Node input & narrow ctx', 'child · nodeDefaults · mode'],
    checkResolve: ['Check resolve cache', '0 diagnostics · input · defaults'],
    runResolve: ['Recompute resolve', 'resolveNode · keepLabels · retain'],
    checkCompile: ['Check compile cache', 'canon · scopeChain/literal · refs'],
    fullReuse: ['Full short-circuit', 'restoreWeaveResources · reused'],
    prepareCompile: ['Prepare partial reuse', 'compileWeaveNode · Prepared*'],
    changed: 'Changed',
    hit: 'Hit',
    miss: 'Miss',
  },
} as const;
