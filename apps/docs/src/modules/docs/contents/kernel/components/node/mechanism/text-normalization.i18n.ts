import type { Lang } from '@/i18n';

/** 行归一化流程图的双语文案 */
export type TextNormalizationCopy = Readonly<{
  input: readonly [string, string];
  check: readonly [string, string];
  collect: readonly [string, string];
  output: readonly [string, string];
}>;

export const textNormalizationI18n: Record<Lang, TextNormalizationCopy> = {
  zh: {
    input: ['正文输入', 'text 或 JSX children'],
    check: ['互斥校验', '至多声明一种来源'],
    collect: ['归一为行数组', '合并字符串与 <Text>'],
    output: ['Node.text', '统一 IRLine 契约'],
  },
  en: {
    input: ['Body input', 'text or JSX children'],
    check: ['Exclusivity check', 'at most one source'],
    collect: ['Normalize lines', 'merge strings & <Text>'],
    output: ['Node.text', 'unified IRLine contract'],
  },
};
