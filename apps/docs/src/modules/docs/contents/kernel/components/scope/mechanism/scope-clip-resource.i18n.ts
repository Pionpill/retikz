import type { Lang } from '@/i18n';

export const scopeClipResourceI18n = {
  zh: {
    schema: ['校验裁剪声明', 'clip · { kind, params }'],
    lower: ['生成 Scene 路径', 'ClipDefinition.lower'],
    registry: ['裁剪注册表', '内置与自定义同入口'],
    store: ['登记裁剪资源', 'Scene.resources.clips'],
    assemble: ['组装 Scene 分组', 'GroupPrimitive.clipRef'],
  },
  en: {
    schema: ['Validate clip spec', 'clip · { kind, params }'],
    lower: ['Produce Scene path', 'ClipDefinition.lower'],
    registry: ['Clip registry', 'Built-in & custom unified'],
    store: ['Register clip resource', 'Scene.resources.clips'],
    assemble: ['Assemble Scene group', 'GroupPrimitive.clipRef'],
  },
} satisfies Record<Lang, Record<'schema' | 'lower' | 'registry' | 'store' | 'assemble', readonly [string, string]>>;
