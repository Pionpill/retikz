import type { Lang } from '@/i18n';

export const paddedCenterPlaygroundI18n = {
  zh: {
    title: '边距盒与中心点参数',
    type: '连接面类型',
    paddedRect: 'paddedRect（四向独立边距）',
    center: 'center（中心点汇聚）',
    top: '上边距 (top)',
    right: '右边距 (right)',
    bottom: '下边距 (bottom)',
    left: '左边距 (left)',
    offsetX: '横向偏移 (offsetX)',
    offsetY: '纵向偏移 (offsetY)',
    presetCenter: '中心点偏移',
  },
  en: {
    title: 'Padded rect & center parameters',
    type: 'Boundary type',
    paddedRect: 'paddedRect (per-side margins)',
    center: 'center (center convergence)',
    top: 'Top margin (top)',
    right: 'Right margin (right)',
    bottom: 'Bottom margin (bottom)',
    left: 'Left margin (left)',
    offsetX: 'X offset (offsetX)',
    offsetY: 'Y offset (offsetY)',
    presetCenter: 'Center offset',
  },
} satisfies Record<Lang, Record<string, string>>;
