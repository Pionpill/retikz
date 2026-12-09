import type { Lang } from '@/i18n';

export const dataLifecycleI18n = {
  zh: {
    authoringGroup: '@retikz/vanilla · @retikz/react',
    coreGroup: '@retikz/core',
    input: ['InputXxx', '作者侧输入 · 简写语法'],
    external: ['JSON / LLM', '外部声明 · 入口输入'],
    ir: ['IRXxx', '可序列化声明 · 稀疏保留'],
    canonical: ['CanonicalXxx', '确定化数据 · 绑定能力'],
    compiled: ['CompiledXxx', '几何与图元 · 阶段产物'],
    normalize: '归一化',
    validate: 'Zod 校验',
    resolve: '声明解析',
    compile: '元素编译',
  },
  en: {
    authoringGroup: '@retikz/vanilla · @retikz/react',
    coreGroup: '@retikz/core',
    input: ['InputXxx', 'Authoring input · shorthands'],
    external: ['JSON / LLM', 'External JSON · ingress'],
    ir: ['IRXxx', 'Serializable IR · sparse fields'],
    canonical: ['CanonicalXxx', 'Resolved data · bound defs'],
    compiled: ['CompiledXxx', 'Geometry & primitives'],
    normalize: 'normalize',
    validate: 'Zod parse',
    resolve: 'resolve',
    compile: 'compile',
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
