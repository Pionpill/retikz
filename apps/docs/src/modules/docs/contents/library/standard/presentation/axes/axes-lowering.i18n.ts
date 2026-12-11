import type { Lang } from '@/i18n';

/** 图中步骤与辅助说明 */
export const axesLoweringI18n: Record<Lang, Array<readonly [string, string]>> = {
  zh: [
    ['Axes IR', '原点 · 范围 · 分轴配置'],
    ['axesDefinition', '校验并匹配 standard.axes'],
    ['lowering', '方向换算 · 格点枚举 · 组装'],
    ['Core IR[]', 'Path[] + 文字 Node[]'],
  ],
  en: [
    ['Axes IR', 'origin · extents · axis config'],
    ['axesDefinition', 'validates standard.axes'],
    ['lowering', 'y-flip · lattice · assembly'],
    ['Core IR[]', 'Path[] + text Node[]'],
  ],
};
