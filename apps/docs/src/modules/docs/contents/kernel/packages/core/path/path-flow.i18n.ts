import type { Lang } from '@/i18n';

export const pathFlowI18n = {
  zh: {
    resolve: ['resolvePath', '绑定 PathDefinition · 解析样式与 marks/arrow'],
    bind: ['bindPathTargets', '读取目标点、世界参考点与连接面'],
    host: ['PathDefinition.compile', '受控宿主上下文（通用扩展边界）'],
    stroke: ['内置 emitStroke', '游标几何 → 裁剪 → 标签/标记 → 箭头收缩'],
    compiled: ['CompiledPath', 'emit(null 为合法空) + boundsPoints'],
    prepared: ['PreparedPathCompilation', '可跳过 targets / emit / stroke 切片'],
  },
  en: {
    resolve: ['resolvePath', 'Bind PathDefinition · resolve style & marks/arrow'],
    bind: ['bindPathTargets', 'Read local/world targets & boundaries'],
    host: ['PathDefinition.compile', 'Controlled host context (extension boundary)'],
    stroke: ['Built-in emitStroke', 'Cursor geometry → clip → labels/marks → arrow shrink'],
    compiled: ['CompiledPath', 'emit (null = valid empty) + boundsPoints'],
    prepared: ['PreparedPathCompilation', 'Skip targets / emit / stroke slices'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
