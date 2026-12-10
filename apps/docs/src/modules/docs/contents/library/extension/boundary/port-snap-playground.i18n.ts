import type { Lang } from '@/i18n';

export const portSnapPlaygroundI18n = {
  zh: {
    title: '端口吸附参数',
    type: '连接面类型',
    cardinal: 'cardinal（四向中点）',
    horizontalPorts: 'horizontalPorts（左右端口）',
    verticalPorts: 'verticalPorts（上下端口）',
    compass: 'compass（八向罗盘）',
    gap: '外扩间隙 (gap)',
    bias: '端口偏移 (bias)',
    presetCardinal: '四向中点',
    presetCompass: '八向罗盘',
  },
  en: {
    title: 'Port-snapping parameters',
    type: 'Boundary type',
    cardinal: 'cardinal (4-way midpoints)',
    horizontalPorts: 'horizontalPorts (left/right)',
    verticalPorts: 'verticalPorts (top/bottom)',
    compass: 'compass (8-way compass)',
    gap: 'Outer gap (gap)',
    bias: 'Port bias (bias)',
    presetCardinal: 'Cardinal',
    presetCompass: 'Compass',
  },
} satisfies Record<Lang, Record<string, string>>;
