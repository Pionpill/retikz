import type { Lang } from '@/i18n';

export const providerOverviewI18n = {
  zh: {
    contrib: ['Contributions', 'roots + providers 目录'],
    index: ['索引与一致性检查', 'buildProviderIndex'],
    closure: ['可达闭包与环检查', 'collectReachableProviders'],
    materialize: ['拓扑物化与参数聚合', 'makeDefinition(params)'],
    output: ['冻结 Definitions', '追加显式定义 → 移交编译'],
  },
  en: {
    contrib: ['Contributions', 'roots + providers catalog'],
    index: ['Index & consistency', 'buildProviderIndex'],
    closure: ['Reachable closure & cycles', 'collectReachableProviders'],
    materialize: ['Topological materialize', 'makeDefinition(params)'],
    output: ['Frozen Definitions', 'Append explicit → compile options'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
