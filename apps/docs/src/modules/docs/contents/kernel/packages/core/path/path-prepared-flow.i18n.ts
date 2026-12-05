import type { Lang } from '@/i18n';

export type PathPreparedFlowCopy = {
  entry: readonly [string, string];
  hitTargets: readonly [string, string];
  bind: readonly [string, string];
  bound: readonly [string, string];
  hitLayoutAll: readonly [string, string];
  layoutGroup: string;
  hitGeom: readonly [string, string];
  hitMetrics: readonly [string, string];
  hitDecoL: readonly [string, string];
  hitBodyL: readonly [string, string];
  emitGroup: string;
  hitELabels: readonly [string, string];
  hitEMarks: readonly [string, string];
  hitEBody: readonly [string, string];
  hitEWrap: readonly [string, string];
  hitStrokeEmit: readonly [string, string];
  hitTopEmit: readonly [string, string];
  output: readonly [string, string];
};

export const pathPreparedFlowI18n: Record<Lang, PathPreparedFlowCopy> = {
  zh: {
    entry: ['compilePath', 'res · ctx · prepared?'],
    hitTargets: ['命中 prepared.targets', '回写目标 · 跳过查表'],
    bind: ['bindPathTargets', '7 类步骤目标索引'],
    bound: ['BoundPath', 'targets · canon · def'],
    hitLayoutAll: ['命中 stroke.layout.overall', '跳过全部描边布局'],
    layoutGroup: 'stroke.layout 局部切片命中',
    hitGeom: ['geometry', '跳过降级 · 裁剪 · 圆角'],
    hitMetrics: ['metrics / positions', '按需跳过弧长与定位'],
    hitDecoL: ['labels / marks', '逐条命中测量与放置'],
    hitBodyL: ['body', '跳过箭头退缩与断线'],
    emitGroup: 'stroke.emit 局部切片命中',
    hitELabels: ['labels', 'content · overall 逐条'],
    hitEMarks: ['marks', 'content · overall 逐条'],
    hitEBody: ['body / arrows', '命 body 兼跳 arrows'],
    hitEWrap: ['wrapOutput', '合并边界与宿主包装'],
    hitStrokeEmit: ['命中 stroke.emit.overall', '跳过 stroke 布局与绘制'],
    hitTopEmit: ['命中 prepared.emit', '含 null · 跳过绑定与全部编译'],
    output: ['CompiledPath', 'targets · emit · stroke?'],
  },
  en: {
    entry: ['compilePath', 'res · ctx · prepared?'],
    hitTargets: ['prepared.targets hit', 'Restore targets · skip lookup'],
    bind: ['bindPathTargets', 'Index 7 target forms'],
    bound: ['BoundPath', 'targets · canon · def'],
    hitLayoutAll: ['stroke.layout.overall hit', 'Skip all stroke layout'],
    layoutGroup: 'stroke.layout partial hits',
    hitGeom: ['geometry', 'Skip lowering · clip · round'],
    hitMetrics: ['metrics / positions', 'Skip lazy arc-length & index'],
    hitDecoL: ['labels / marks', 'Per-item measure & place'],
    hitBodyL: ['body', 'Skip pullbacks & splits'],
    emitGroup: 'stroke.emit partial hits',
    hitELabels: ['labels', 'content · overall per item'],
    hitEMarks: ['marks', 'content · overall per item'],
    hitEBody: ['body / arrows', 'body hit also skips arrows'],
    hitEWrap: ['wrapOutput', 'Merge bounds & host wrap'],
    hitStrokeEmit: ['stroke.emit.overall hit', 'Skip stroke layout & emit'],
    hitTopEmit: ['prepared.emit hit', 'Incl. null · skip bind & compile'],
    output: ['CompiledPath', 'targets · emit · stroke?'],
  },
};
