import type { Lang } from '@/i18n';

export type PathStrokeFlowCopy = {
  layoutGroup: string;
  emitGroup: string;
  geometry: readonly [string, string];
  metrics: readonly [string, string];
  decors: readonly [string, string];
  body: readonly [string, string];
  prepLayout: readonly [string, string];
  layoutOverall: readonly [string, string];
  emitBody: readonly [string, string];
  emitLabels: readonly [string, string];
  emitMarks: readonly [string, string];
  wrap: readonly [string, string];
  prepEmit: readonly [string, string];
  emitOverall: readonly [string, string];
};

export const pathStrokeFlowI18n: Record<Lang, PathStrokeFlowCopy> = {
  zh: {
    layoutGroup: 'layoutStrokePath（几何与装饰布局）',
    emitGroup: 'emitStrokePath（三路图元与包装）',
    geometry: ['geometry · 降级与圆角', '游标裁剪 · 保留原/圆角命令'],
    metrics: ['metrics / positions', '按需建弧长与位置模型'],
    decors: ['labels / marks 布局', '采样切线 · 收集断口区间'],
    body: ['body · 保护区与裁切', '端点收缩 + 标签留白切分'],
    prepLayout: ['prepared.layout', 'overall 跳过或逐项命中'],
    layoutOverall: ['layout.overall', 'StrokePathLayout | null'],
    emitBody: ['body + arrows', '连续切子路径 / 断口片段'],
    emitLabels: ['labels · 标签图元', '文本与公式边界点'],
    emitMarks: ['marks · 标记图元', '延迟登记外观并算包围盒'],
    wrap: ['wrapOutput', '外层变换 · 元数据 · bounds'],
    prepEmit: ['prepared.emit', 'overall 跳过或按路复用'],
    emitOverall: ['emit.overall', 'PathEmitOutput | null'],
  },
  en: {
    layoutGroup: 'layoutStrokePath (layout)',
    emitGroup: 'emitStrokePath (emission)',
    geometry: ['geometry · lower & round', 'Clip · keep raw/rounded'],
    metrics: ['metrics / positions', 'Lazy arc-length model'],
    decors: ['labels / marks layout', 'Sample · gather gaps'],
    body: ['body · shrink & cut', 'Protected ranges + splits'],
    prepLayout: ['prepared.layout', 'Skip all or hit per slice'],
    layoutOverall: ['layout.overall', 'StrokePathLayout | null'],
    emitBody: ['body + arrows', 'Continuous / cut fragments'],
    emitLabels: ['labels · primitives', 'Text & TeX bounds'],
    emitMarks: ['marks · primitives', 'Lazy paint & mark bounds'],
    wrap: ['wrapOutput', 'Transforms · meta · bounds'],
    prepEmit: ['prepared.emit', 'Skip all or hit per lane'],
    emitOverall: ['emit.overall', 'PathEmitOutput | null'],
  },
};
