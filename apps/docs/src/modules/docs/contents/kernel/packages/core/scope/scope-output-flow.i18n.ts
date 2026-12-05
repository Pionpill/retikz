import type { Lang } from '@/i18n';

export type ScopeOutputFlowCopy = {
  entry: readonly [string, string];
  channelsGroup: string;
  deco: readonly [string, string];
  layout: readonly [string, string];
  groupProps: readonly [string, string];
  output: readonly [string, string];
};

export const scopeOutputFlowI18n: Record<Lang, ScopeOutputFlowCopy> = {
  zh: {
    entry: ['子输出 bounds[]', 'CompileBounds[]'],
    channelsGroup: 'projectScopeOutputBounds 双通道投影',
    deco: ['装饰贡献（decoration）', '施加 transforms + clipRef 裁剪截断'],
    layout: ['布局贡献（节点占位）', '保留 shadow · 仅施加 transforms'],
    groupProps: ['GroupPrimitive 属性', 'transforms · clipRef · 不含 children'],
    output: ['父层视框边界', 'LayoutBoundsContribution[]'],
  },
  en: {
    entry: ['Child bounds[]', 'CompileBounds[]'],
    channelsGroup: 'projectScopeOutputBounds dual channels',
    deco: ['Decorative (decoration)', 'Apply transforms + clipRef clipping'],
    layout: ['Layout (node footprints)', 'Keep shadow · apply transforms only'],
    groupProps: ['GroupPrimitive attrs', 'transforms · clipRef · child-free'],
    output: ['Parent viewport bounds', 'LayoutBoundsContribution[]'],
  },
};
