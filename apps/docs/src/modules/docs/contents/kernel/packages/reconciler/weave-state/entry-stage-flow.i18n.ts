/** Weave 条目阶段状态计算与跳过流程图的双语标签 */
export const entryStageFlowI18n = {
  zh: {
    origin: ['origin', '作者输入 + 继承上下文'],
    checkResolve: ['比对 resolve 缓存', '输入 own · 默认样式与主题'],
    computeResolve: ['重算 resolve', 'Core resolve* → Canonical*'],
    checkCompile: ['比对 compile 缓存', 'Canonical* · 变换链 · 引用读取'],
    computeCompile: ['重算 compile', 'Core compile*（可复用 Prepared*）'],
    contribution: ['contribution', '组装图元、名称绑定与边界'],
    changed: '变化',
    sameSkip: '相同跳过',
  },
  en: {
    origin: ['origin', 'Authored input + inherited context'],
    checkResolve: ['Check resolve cache', 'own input · defaults & theme'],
    computeResolve: ['Recompute resolve', 'Core resolve* → Canonical*'],
    checkCompile: ['Check compile cache', 'Canonical* · transforms · reads'],
    computeCompile: ['Recompute compile', 'Core compile* (with Prepared*)'],
    contribution: ['contribution', 'Assemble primitives, bindings & bounds'],
    changed: 'Changed',
    sameSkip: 'Skip',
  },
} as const;
