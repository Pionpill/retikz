import type { Lang } from '@/i18n';

export const scopeFlowI18n = {
  zh: {
    ir: ['IRScope', '继承 · 变换与子树'],
    resolveCtx: ['ScopeResolveContext', '父级继承 · 注册表 · 距离'],
    resolve: ['resolveScope', '继承复用 · 绑定能力'],
    canon: ['CanonicalScope', '子树前规范化配置'],
    compileCtx: ['ScopeCompileContext', '子布局 · 定位 · 裁剪登记'],
    groupCaption: '两段编译（跨子树）',
    prep: ['prepareScopePlacement', '子树前：冻结初步变换'],
    subtree: ['Reconciler 遍历子树', '收集有序子布局 layouts'],
    compile: ['compileScope', '子树后：包络与最终变换'],
    compiled: ['CompiledScope', '包络 · 变换与分组属性'],
    prepared: ['PreparedScopeCompilation', '跳过 envelope / placement / clip'],
  },
  en: {
    ir: ['IRScope', 'Inheritance & children'],
    resolveCtx: ['ScopeResolveContext', 'Parent · registries · dist'],
    resolve: ['resolveScope', 'Reuse · bind abilities'],
    canon: ['CanonicalScope', 'Pre-subtree config'],
    compileCtx: ['ScopeCompileContext', 'Layouts · pos · clip reg'],
    groupCaption: 'Two-phase compile',
    prep: ['prepareScopePlacement', 'Pre-subtree: initial transforms'],
    subtree: ['Reconciler subtree', 'Collect child layouts'],
    compile: ['compileScope', 'Post-subtree: envelope & emit'],
    compiled: ['CompiledScope', 'Envelope, transforms & attrs'],
    prepared: ['PreparedScopeCompilation', 'Skip envelope / placement / clip'],
  },
} as const satisfies Record<
  Lang,
  {
    ir: readonly [string, string];
    resolveCtx: readonly [string, string];
    resolve: readonly [string, string];
    canon: readonly [string, string];
    compileCtx: readonly [string, string];
    groupCaption: string;
    prep: readonly [string, string];
    subtree: readonly [string, string];
    compile: readonly [string, string];
    compiled: readonly [string, string];
    prepared: readonly [string, string];
  }
>;
