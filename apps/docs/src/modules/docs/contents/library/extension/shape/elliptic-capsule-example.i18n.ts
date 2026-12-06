import type { Lang } from '@/i18n';

/** Elliptic Capsule 形状面板的双语文案 */
export const ellipticCapsuleExampleI18n = {
  zh: {
    title: '半椭圆端胶囊形',
    axis: '主轴',
    vertical: '垂直',
    horizontal: '水平',
    capDepth: '端部深度',
  },
  en: {
    title: 'Elliptic capsule',
    axis: 'Main axis',
    vertical: 'Vertical',
    horizontal: 'Horizontal',
    capDepth: 'Cap depth',
  },
} satisfies Record<Lang, Record<string, string>>;
