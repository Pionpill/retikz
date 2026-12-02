import type { Lang } from '@/i18n';

/** opaque-color-flow 的本地化文案 */
export type OpaqueColorFlowI18n = Readonly<{
  label1: string;
  label2: string;
  label3: string;
  label4: string;
  label5: string;
  label6: string;
}>;

/** 按文档语言获取 opaque-color-flow 文案 */
export const opaqueColorFlowI18n: Record<Lang, OpaqueColorFlowI18n> = {
  zh: {
    label1: '输入',
    label2: '校验权重 0..1',
    label3: '解析静态颜色',
    label4: '内置命名颜色表',
    label5: '校验底色不透明',
    label6: 'sRGB source-over 合成（a × weight）',
  },
  en: {
    label1: 'Inputs',
    label2: 'Validate weight 0..1',
    label3: 'Parse static colors',
    label4: 'Named color map',
    label5: 'Require opaque backdrop',
    label6: 'sRGB source-over (a × weight)',
  },
};
