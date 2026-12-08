import type { Lang } from '@/i18n';

/** 自动对比色判定流程图的双语文案 */
export type TextContrastFlowCopy = Readonly<{
  fill: readonly [string, string];
  decide: readonly [string, string];
  contrast: readonly [string, string];
  fallback: readonly [string, string];
  yes: string;
  no: string;
}>;

export const textContrastFlowI18n: Record<Lang, TextContrastFlowCopy> = {
  zh: {
    fill: ['最终背景填充', '样式级联后的 fill'],
    decide: ['静态且不透明？', '可闭合求值且 α = 1'],
    contrast: ['黑白对比色', '#000000 或 #ffffff'],
    fallback: ['currentColor', '附带未解析 warning'],
    yes: '是',
    no: '否',
  },
  en: {
    fill: ['Effective fill', 'post-cascade fill'],
    decide: ['Static & opaque?', 'closed color, α = 1'],
    contrast: ['Black or white', '#000000 or #ffffff'],
    fallback: ['currentColor', 'plus unresolved warning'],
    yes: 'Yes',
    no: 'No',
  },
};
