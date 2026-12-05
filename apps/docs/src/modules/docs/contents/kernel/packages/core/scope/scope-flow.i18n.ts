import type { Lang } from '@/i18n';

export const scopeFlowI18n = {
  zh: {
    resolve: ['resolveScope', '继承环境 · 绑定包络与 Clip'],
    prep: ['prepareScopePlacement', '前置不依赖包络的变换'],
    subtree: ['调用方执行子树', '收集 layouts（Reconciler）'],
    compile: ['compileScope', '包络计算 · 最终放置 · 分组属性'],
    compiled: ['CompiledScope', '几何包络 + 不含 children 的分组'],
    prepared: ['PreparedScopeCompilation', '可跳过 envelope / preparation / placement / clip'],
  },
  en: {
    resolve: ['resolveScope', 'Inheritance · bind envelope & Clip'],
    prep: ['prepareScopePlacement', 'Preliminary envelope-free transforms'],
    subtree: ['Caller runs subtree', 'Collects child layouts (Reconciler)'],
    compile: ['compileScope', 'Envelope · final placement · group attrs'],
    compiled: ['CompiledScope', 'Envelope + child-free group attrs'],
    prepared: ['PreparedScopeCompilation', 'Skip envelope / preparation / placement / clip'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
