import type { Lang } from '@/i18n';

/** contour-fillet 的本地化文案 */
export type ContourFilletI18n = Readonly<{
  label1: string;
  label2: string;
  label3: string;
  label4: string;
  label5: string;
  label6: string;
  label7: string;
  label8: string;
  label9: string;
  label10: string;
}>;

/** 按文档语言获取 contour-fillet 文案 */
export const contourFilletI18n: Record<Lang, ContourFilletI18n> = {
  zh: {
    label1: '圆角轮廓与射线求交',
    label2: '轮廓形状',
    label3: '五边形',
    label4: '凹星形',
    label5: '直线与圆弧',
    label6: '圆角半径',
    label7: '射线角度',
    label8: '圆角五边形',
    label9: '凹星形倒角',
    label10: '弧线混合轮廓',
  },
  en: {
    label1: 'Filleted contour & ray hit',
    label2: 'Contour shape',
    label3: 'Pentagon',
    label4: 'Concave star',
    label5: 'Line & arc',
    label6: 'Fillet radius',
    label7: 'Ray angle',
    label8: 'Rounded pentagon',
    label9: 'Concave star fillets',
    label10: 'Mixed line & arc',
  },
};
