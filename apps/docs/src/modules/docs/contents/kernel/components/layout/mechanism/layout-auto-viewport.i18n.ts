import type { Lang } from '@/i18n';

export const layoutAutoViewportI18n = {
  zh: {
    bounds: ['内容布局边界', '(20, 30, 80, 40)'],
    padding: ['四边扩展', '(x-p, y-p, w+2p, h+2p)'],
    config: ['compile.padding', '默认 p = 10'],
    viewport: ['自动视窗', '(10, 20, 100, 60)'],
  },
  en: {
    bounds: ['Content bounds', '(20, 30, 80, 40)'],
    padding: ['Expand four sides', '(x-p, y-p, w+2p, h+2p)'],
    config: ['compile.padding', 'default p = 10'],
    viewport: ['Auto viewport', '(10, 20, 100, 60)'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
