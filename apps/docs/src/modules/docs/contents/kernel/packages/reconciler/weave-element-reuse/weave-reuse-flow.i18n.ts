/** Weave 三层阶段复用漏斗流程图的双语标签 */
export const weaveReuseFlowI18n = {
  zh: {
    entry: ['受影响条目进入执行', 'executeWeave*'],
    layer1: ['层 1：核对输入与窄解析上下文', 'origin.own · resolve ctx'],
    resolve: ['重跑 Core resolve', 'resolve*() · retain*()'],
    layer2: ['层 2：核对 canon、变换与引用', 'canon · chain · refs'],
    fullReuse: ['整体短路复用', 'restoreWeaveResources()'],
    layer3: ['层 3：挑选 Prepared* 局部切片', 'layout · emit · targets'],
    compile: ['带切片重跑 Core compile', 'compile*(canon, ctx, prepared)'],
  },
  en: {
    entry: ['Affected entry executes', 'executeWeave*'],
    layer1: ['Layer 1: input & resolve ctx', 'origin.own · resolve ctx'],
    resolve: ['Re-run Core resolve', 'resolve*() · retain*()'],
    layer2: ['Layer 2: canon, chain & refs', 'canon · chain · refs'],
    fullReuse: ['Full short-circuit reuse', 'restoreWeaveResources()'],
    layer3: ['Layer 3: pick Prepared* slices', 'layout · emit · targets'],
    compile: ['Partial Core compile', 'compile*(canon, ctx, prepared)'],
  },
} as const;
