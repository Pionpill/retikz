import type { Lang } from '@/i18n';

/** Cross 形状面板的双语文案 */
export const crossExampleI18n = {
  zh: {
    title: '十字形',
    horizontalWidth: '水平臂宽度',
    verticalWidth: '垂直臂宽度',
    topHeight: '上方延伸',
    rightHeight: '右方延伸',
    bottomHeight: '下方延伸',
    leftHeight: '左方延伸',
    fill: '填充色',
  },
  en: {
    title: 'Cross',
    horizontalWidth: 'Horizontal arm width',
    verticalWidth: 'Vertical arm width',
    topHeight: 'Top extent',
    rightHeight: 'Right extent',
    bottomHeight: 'Bottom extent',
    leftHeight: 'Left extent',
    fill: 'Fill',
  },
} satisfies Record<Lang, Record<string, string>>;
