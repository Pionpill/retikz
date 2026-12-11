import type { Lang } from '@/i18n';

export const functionLogicPlaygroundI18n = {
  zh: {
    title: 'Function / Logic 配置',
    bodyMode: 'body 形态',
    textBody: '纯文本 (string)',
    mixedBody: '结构化混排数组 (items)',
    sectionsBody: '多逻辑分区 (sections)',
    returnsMode: 'returns 形态',
    textReturns: '单行文本',
    fieldsReturns: '结构化对象字段 (fields)',
    showLogicTitle: 'LogicBlock 自定义分区标题',
    presetSections: '多分区逻辑 + 字段返回',
  },
  en: {
    title: 'Function / Logic options',
    bodyMode: 'Body form',
    textBody: 'Plain text (string)',
    mixedBody: 'Mixed items array',
    sectionsBody: 'Multi-section body',
    returnsMode: 'Returns form',
    textReturns: 'Single-line text',
    fieldsReturns: 'Structured fields',
    showLogicTitle: 'Custom LogicBlock title',
    presetSections: 'Multi-section + field returns',
  },
} as const satisfies Record<Lang, Record<string, string>>;
