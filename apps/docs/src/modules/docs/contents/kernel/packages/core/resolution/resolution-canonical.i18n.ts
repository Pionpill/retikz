import type { Lang } from '@/i18n';

export const resolutionCanonicalI18n = {
  zh: {
    inputTitle: '输入：IRNode A（稀疏声明）',
    scopeTitle: '继承：Scope defaults + Light 主题',
    outputTitle: '输出：CanonicalNode（关键变化字段）',
    arrow: 'resolveNode',
  },
  en: {
    inputTitle: 'Input: IRNode A (sparse declaration)',
    scopeTitle: 'Inherited: Scope defaults + Light theme',
    outputTitle: 'Output: CanonicalNode (key resolved fields)',
    arrow: 'resolveNode',
  },
} as const satisfies Record<Lang, Record<string, string>>;
