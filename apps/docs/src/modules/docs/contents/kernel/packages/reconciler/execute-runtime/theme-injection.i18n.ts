import type { Lang } from '@/i18n';

/** Theme 注入机制流程图双语文本 */
export const themeInjectionI18n = {
  zh: {
    rootResolve: ['根入口解析主题', 'resolveTheme(DEFAULT, ir.theme)'],
    rootInputs: ['根级输入', 'DEFAULT · ir.theme · themeRegistry'],
    execCtx: ['ExecutionCompileContext.theme', '冻结根级 CanonicalTheme'],
    scopeGroup: 'Scope 局部派生（resolveScope）',
    scopeReuse: ['无覆盖或 name / mode 未变', '直接复用父级引用'],
    scopeDerive: ['name / mode 发生变化', '重算 colors 并冻结新主题'],
    scopeInputs: ['局部覆盖与查表', 'scope.theme · themeRegistry'],
    consume: ['叶子与路径消费', '读取当前帧 inheritance.theme'],
  },
  en: {
    rootResolve: ['Root Theme Resolve', 'resolveTheme(DEFAULT, ir.theme)'],
    rootInputs: ['Root Inputs', 'DEFAULT · ir.theme · themeRegistry'],
    execCtx: ['ExecutionCompileContext.theme', 'Frozen root CanonicalTheme'],
    scopeGroup: 'Scope Local Derivation (resolveScope)',
    scopeReuse: ['No override or same name / mode', 'Reuse parent reference directly'],
    scopeDerive: ['name or mode changed', 'Recompute colors & freeze new theme'],
    scopeInputs: ['Local Override & Registry', 'scope.theme · themeRegistry'],
    consume: ['Leaf & Path Consumption', 'Read frame inheritance.theme'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
