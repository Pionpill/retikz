import type { Lang } from '@/i18n';

export const registryMapI18n = {
  zh: {
    singleTitle: '普通注册表：Map<name, Def>',
    compTitle: 'Composite：Map<namespace, …>',
    irSingle: 'IR: shape: { type: "cloud", params }',
    irComp: 'IR: { namespace: "example", type: "pair", gap: 180 }',
  },
  en: {
    singleTitle: 'Standard: Map<name, Def>',
    compTitle: 'Composite: Map<namespace, …>',
    irSingle: 'IR: shape: { type: "cloud", params }',
    irComp: 'IR: { namespace: "example", type: "pair", gap: 180 }',
  },
} as const satisfies Record<Lang, Record<string, string>>;
