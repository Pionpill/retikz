import type { Lang } from '@/i18n';

/** 分组发射与空分组省略流程图的双语文本 */
export const scopeGroupEmitI18n = {
  zh: {
    check: ['shouldEmitScopeGroup', '子图元 · 变换 · id · clipRef'],
    prune: ['省略空匿名分组', '跳过动画与 GroupPrimitive'],
    pruneLabel: '均为空',
    bindAnim: ['bindScopeOutputAnimations', '解析并绑定分组动画'],
    emitGroup: ['emitScopeGroup', 'zIndex 排序 · 写 GroupPrimitive'],
    bounds: ['projectScopeOutputBounds', '投影可见边界至父帧 bounds'],
  },
  en: {
    check: ['shouldEmitScopeGroup', 'children · transforms · id · clipRef'],
    prune: ['Prune Empty Group', 'Skip animations & GroupPrimitive'],
    pruneLabel: 'All empty',
    bindAnim: ['bindScopeOutputAnimations', 'Resolve & attach group animations'],
    emitGroup: ['emitScopeGroup', 'Sort by zIndex · emit GroupPrimitive'],
    bounds: ['projectScopeOutputBounds', 'Project visual bounds to parent'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;

