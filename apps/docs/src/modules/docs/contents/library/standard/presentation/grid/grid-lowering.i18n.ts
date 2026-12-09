import type { Lang } from '@/i18n';

export const gridLoweringI18n = {
  zh: {
    ir: ['Grid IR', '范围 · 格线 · 定位'],
    normalize: ['规范化输入', '角点排序 · 局部中心'],
    lattice: ['枚举格点', 'x / y 坐标与相对索引'],
    assemble: ['分类与组装', '普通线 · 主线 · 边框'],
    output: ['Core Path[] / Scope', '中心定位交由 Core 解析'],
  },
  en: {
    ir: ['Grid IR', 'bounds · line · position'],
    normalize: ['Normalize input', 'sort corners · local origin'],
    lattice: ['Enumerate lattice', 'x / y ticks & relative indices'],
    assemble: ['Classify & assemble', 'minor · major · border'],
    output: ['Core Path[] / Scope', 'center resolved by Core'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
