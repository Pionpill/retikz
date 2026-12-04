import type { Lang } from '@/i18n';

export const providerClosureI18n = {
  zh: {
    indexTitle: 'Provider 索引表（同键校验并收集 params）',
    orderTitle: '拓扑物化顺序（依赖先于消费方；未达项跳过）',
    depLabel: '依赖',
    unusedValue: 'deps: []（未从 roots 可达）',
  },
  en: {
    indexTitle: 'Provider index (same-key checks & params)',
    orderTitle: 'Topological materialization (deps first; unused skipped)',
    depLabel: 'depends on',
    unusedValue: 'deps: [] (outside roots)',
  },
} as const satisfies Record<Lang, Record<string, string>>;
