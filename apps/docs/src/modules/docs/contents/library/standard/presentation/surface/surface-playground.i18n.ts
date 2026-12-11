import type { Lang } from '@/i18n';

export const surfacePlaygroundI18n = {
  zh: {
    title: 'Surface 外观与裁剪',
    padding: '内边距 (padding)',
    cornerRadius: '圆角半径 (cornerRadius)',
    overflow: '溢出策略 (overflow)',
    visible: '保留溢出 (visible)',
    clip: '裁切内容 (clip)',
    showBackground: '启用背景填充',
    borderColor: '边框颜色',
    borderWidth: '边框宽度',
    presetClipped: '圆角裁切卡片',
  },
  en: {
    title: 'Surface appearance & clipping',
    padding: 'Padding',
    cornerRadius: 'Corner radius',
    overflow: 'Overflow',
    visible: 'Visible',
    clip: 'Clip',
    showBackground: 'Enable background fill',
    borderColor: 'Border stroke',
    borderWidth: 'Border width',
    presetClipped: 'Rounded clipped card',
  },
} as const satisfies Record<Lang, Record<string, string>>;
