import type { Lang } from '@/i18n';

/** Ribbon 标注示例与面板的双语文案 */
export const ribbonLabelI18n = {
  zh: {
    title: 'Ribbon 标注',
    position: '位置',
    placement: '放置',
    inside: '内部',
    outside: '外侧',
    side: '侧边',
    top: '上侧',
    bottom: '下侧',
    left: '左侧',
    right: '右侧',
    sloped: '沿路径旋转',
    labelText: '128 件',
  },
  en: {
    title: 'Ribbon label',
    position: 'Position',
    placement: 'Placement',
    inside: 'Inside',
    outside: 'Outside',
    side: 'Side',
    top: 'Top',
    bottom: 'Bottom',
    left: 'Left',
    right: 'Right',
    sloped: 'Rotate along path',
    labelText: '128 items',
  },
} satisfies Record<Lang, Record<string, string>>;
