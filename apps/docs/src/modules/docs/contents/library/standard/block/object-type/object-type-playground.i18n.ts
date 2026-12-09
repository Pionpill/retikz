import type { Lang } from '@/i18n';

export const objectTypePlaygroundI18n = {
  zh: {
    title: 'Object / Type 配置',
    typeMode: 'TypeBlock 写法',
    structure: '结构写法 (attributes / methods)',
    definition: '表达式写法 (definition)',
    showTemplates: '显示泛型 templates',
    hideSectionTitles: '隐藏全部分区标题',
    methodsFirst: '将 methods 排在前面',
    presetAlias: '类型别名 + 极简标题',
  },
  en: {
    title: 'Object / Type options',
    typeMode: 'TypeBlock form',
    structure: 'Structural (attributes / methods)',
    definition: 'Expression (definition)',
    showTemplates: 'Show templates',
    hideSectionTitles: 'Hide all section titles',
    methodsFirst: 'Order methods first',
    presetAlias: 'Type alias + hidden titles',
  },
} as const satisfies Record<Lang, Record<string, string>>;
