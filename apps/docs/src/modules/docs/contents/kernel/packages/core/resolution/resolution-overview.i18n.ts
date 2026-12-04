import type { Lang } from '@/i18n';

export const resolutionOverviewI18n = {
  zh: {
    source: ['IRXxx', '稀疏声明 · 已过入口校验'],
    context: ['解析上下文', 'Scope 默认 · Theme · 注册表'],
    merge: ['继承合并', '通用默认 → 实体通道 → 元素自身'],
    expand: ['展开与绑定', '颜色 · 阴影 · 能力 Definition'],
    canonical: ['CanonicalXxx', '字段确定 · 移交元素编译'],
  },
  en: {
    source: ['IRXxx', 'Sparse IR · validated at ingress'],
    context: ['Resolve Context', 'Scope defaults · Theme · registries'],
    merge: ['Inherit & merge', 'Shared → entity channel → element'],
    expand: ['Expand & bind', 'Color · shadow · capability Definition'],
    canonical: ['CanonicalXxx', 'Fields resolved · ready to compile'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
