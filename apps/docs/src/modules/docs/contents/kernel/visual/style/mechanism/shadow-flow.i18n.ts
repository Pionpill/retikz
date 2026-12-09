import type { Lang } from '@/i18n';

/** 阴影解析与双路消费流程图的双语文案 */
export type ShadowFlowCopy = Readonly<{
  input: readonly [string, string];
  resolve: readonly [string, string];
  geometry: readonly [string, string];
  draw: readonly [string, string];
  bounds: readonly [string, string];
}>;

export const shadowFlowI18n: Record<Lang, ShadowFlowCopy> = {
  zh: {
    input: ['shadow 输入', '预设档位或对象覆盖'],
    resolve: ['resolveDropShadow', '展开预设并合并字段'],
    geometry: ['主几何样式', '已解析 shadow 进 Scene'],
    draw: ['绘制投影', 'SVG feDropShadow / Canvas'],
    bounds: ['估算可见范围', '扩大自动 viewBox'],
  },
  en: {
    input: ['Shadow input', 'preset or explicit fields'],
    resolve: ['resolveDropShadow', 'expand & merge fields'],
    geometry: ['Geometry style', 'resolved shadow in Scene'],
    draw: ['Draw shadow', 'SVG feDropShadow / Canvas'],
    bounds: ['Estimate extent', 'expand auto viewBox'],
  },
};
