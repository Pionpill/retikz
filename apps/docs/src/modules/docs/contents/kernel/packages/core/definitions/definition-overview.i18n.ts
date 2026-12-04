import type { Lang } from '@/i18n';

export const definitionOverviewI18n = {
  zh: {
    builtins: ['内置定义', 'BUILTIN_*'],
    custom: ['自定义定义', 'defineXxx(...)'],
    registry: ['统一注册表', 'createProviderRegistry', 'resolveCompositeRegistry'],
    resolve: ['声明绑定', '按键查表 + Schema 解析参数'],
    consume: ['受控消费', 'guardProviderOutput 隔离回调'],
  },
  en: {
    builtins: ['Built-in definitions', 'BUILTIN_*'],
    custom: ['Custom definitions', 'defineXxx(...)'],
    registry: ['Unified registry', 'createProviderRegistry', 'resolveCompositeRegistry'],
    resolve: ['Declaration binding', 'Key lookup + Schema param parsing'],
    consume: ['Guarded consumption', 'guardProviderOutput isolates callbacks'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, ...Array<string>]>>;
