import type { Lang } from '@/i18n';

export type NodeCompileFlowCopy = {
  layoutGroup: string;
  emitGroup: string;
  layoutContent: readonly [string, string];
  layoutFrame: readonly [string, string];
  layoutPlacement: readonly [string, string];
  layoutLabels: readonly [string, string];
  prepLayout: readonly [string, string];
  layoutOverall: readonly [string, string];
  emitFrame: readonly [string, string];
  emitContent: readonly [string, string];
  emitLabels: readonly [string, string];
  emitAssemble: readonly [string, string];
  prepEmit: readonly [string, string];
  emitOverall: readonly [string, string];
};

export const nodeCompileFlowI18n: Record<Lang, NodeCompileFlowCopy> = {
  zh: {
    layoutGroup: 'layoutNode（几何与排版）',
    emitGroup: 'emitNode（图元绘制与组装）',
    layoutContent: ['content · 正文测量', '折行 · 混排 · 基线'],
    layoutFrame: ['frame · 外框尺寸', '边距 · 外接 · 宽度反馈'],
    layoutPlacement: ['placement · 主体位置', '坐标求值 · 自身锚点'],
    layoutLabels: ['labels · 附属标签', '逐条测量 · 相对偏移'],
    prepLayout: ['prepared.layout', 'overall 整体跳过或逐项命中'],
    layoutOverall: ['layout.overall', 'CompiledNodeLayout'],
    emitFrame: ['frame · 外框图元', '轮廓路径与样式'],
    emitContent: ['content · 正文图元', '文本行与局部裁区'],
    emitLabels: ['labels · 标签图元', '逐条文本与引线'],
    emitAssemble: ['组装输出', '分组 · 旋转 · bounds'],
    prepEmit: ['prepared.emit', 'overall 整体跳过或逐路命中'],
    emitOverall: ['emit.overall', 'NodeEmitOutput'],
  },
  en: {
    layoutGroup: 'layoutNode (layout)',
    emitGroup: 'emitNode (emission)',
    layoutContent: ['content · text', 'Wrap · inline · baselines'],
    layoutFrame: ['frame · body frame', 'Insets · width feedback'],
    layoutPlacement: ['placement · position', 'Coords · selfAnchor'],
    layoutLabels: ['labels · perimeter', 'Measure · relative offset'],
    prepLayout: ['prepared.layout', 'Skip all or hit per slice'],
    layoutOverall: ['layout.overall', 'CompiledNodeLayout'],
    emitFrame: ['frame · contour', 'Frame primitives'],
    emitContent: ['content · text', 'Text lines & clips'],
    emitLabels: ['labels · markers', 'Per-label & pins'],
    emitAssemble: ['Assemble', 'Group · rotate · bounds'],
    prepEmit: ['prepared.emit', 'Skip all or hit per lane'],
    emitOverall: ['emit.overall', 'NodeEmitOutput'],
  },
};
