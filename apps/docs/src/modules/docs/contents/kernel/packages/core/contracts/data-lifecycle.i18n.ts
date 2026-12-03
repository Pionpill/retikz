import type { Lang } from '@/i18n';

export const dataLifecycleI18n = {
  zh: {
    input: ['InputXxx', '作者侧输入 · 简写语法'],
    ir: ['IRXxx', '可序列化声明 · 稀疏保留'],
    canonical: ['CanonicalXxx', '确定化语义 · 绑定能力'],
    compiled: ['CompiledXxx', '几何与图元 · 阶段产物'],
    normalize: '归一化',
    resolve: '语义解析',
    compile: '元素编译',
  },
  en: {
    input: ['InputXxx', 'Authoring input · shorthands'],
    ir: ['IRXxx', 'Serializable IR · sparse fields'],
    canonical: ['CanonicalXxx', 'Resolved semantics · bound defs'],
    compiled: ['CompiledXxx', 'Geometry & primitives · output'],
    normalize: 'normalize',
    resolve: 'resolve',
    compile: 'compile',
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
