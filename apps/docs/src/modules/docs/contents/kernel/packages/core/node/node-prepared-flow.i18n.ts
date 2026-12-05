import type { Lang } from '@/i18n';

export type NodePreparedFlowCopy = {
  entry: readonly [string, string];
  hitLayoutAll: readonly [string, string];
  layoutGroup: string;
  hitBody: readonly [string, string];
  hitLabelsL: readonly [string, string];
  hitPlace: readonly [string, string];
  layoutOverall: readonly [string, string];
  hitEmitAll: readonly [string, string];
  emitGroup: string;
  hitEFrame: readonly [string, string];
  hitEContent: readonly [string, string];
  hitELabels: readonly [string, string];
  hitEOut: readonly [string, string];
  output: readonly [string, string];
};

export const nodePreparedFlowI18n: Record<Lang, NodePreparedFlowCopy> = {
  zh: {
    entry: ['compileNode', 'canon · ctx · prepared?'],
    hitLayoutAll: ['命中 layout.overall', '跳过全部布局计算'],
    layoutGroup: 'layoutNode 局部切片命中',
    hitBody: ['content / frame', '单命跳测量或反馈 · 双命整块跳过'],
    hitLabelsL: ['labels[i]', 'measurement · placement 逐条命中'],
    hitPlace: ['placement', '跳过定位求值与锚点双空间对齐'],
    layoutOverall: ['layout.overall', 'CompiledNodeLayout'],
    hitEmitAll: ['命中 emit.overall', '跳过全部绘制与 bounds'],
    emitGroup: 'emitNode 局部切片命中',
    hitEFrame: ['frame', '跳过形状 emit 与快照'],
    hitEContent: ['content', '跳过正文/公式与裁区'],
    hitELabels: ['labels[i].overall', '逐条跳过标签与 pin'],
    hitEOut: ['emitNodeOutput', '组装分组 · 变换 · bounds'],
    output: ['CompiledNode', '双 overall 仅余 alignmentGuides'],
  },
  en: {
    entry: ['compileNode', 'canon · ctx · prepared?'],
    hitLayoutAll: ['layout.overall hit', 'Skip all layout passes'],
    layoutGroup: 'layoutNode partial slice hits',
    hitBody: ['content / frame', 'Skip text or reflow; skip both if paired'],
    hitLabelsL: ['labels[i]', 'measurement · placement per label'],
    hitPlace: ['placement', 'Skip position & anchor alignment'],
    layoutOverall: ['layout.overall', 'CompiledNodeLayout'],
    hitEmitAll: ['emit.overall hit', 'Skip all emission & bounds'],
    emitGroup: 'emitNode partial slice hits',
    hitEFrame: ['frame', 'Skip shape emit & snapshot'],
    hitEContent: ['content', 'Skip text/TeX & clip'],
    hitELabels: ['labels[i].overall', 'Skip label & pin per item'],
    hitEOut: ['emitNodeOutput', 'Group · rotate · bounds'],
    output: ['CompiledNode', 'Dual overall leaves guides only'],
  },
};
