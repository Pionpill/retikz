import type { Lang } from '@/i18n';

export type NodeEmitFlowCopy = {
  entry: readonly [string, string];
  hitEmitAll: readonly [string, string];
  lanesGroup: string;
  eFrame: readonly [string, string];
  eContent: readonly [string, string];
  eLabels: readonly [string, string];
  decouple: readonly [string, string];
  outGroup: string;
  grouping: readonly [string, string];
  bounds: readonly [string, string];
  output: readonly [string, string];
};

export const nodeEmitFlowI18n: Record<Lang, NodeEmitFlowCopy> = {
  zh: {
    entry: ['emitNode', 'canon · layout · prep?'],
    hitEmitAll: ['命中 emit.overall', '跳过三路图元与 bounds 组装'],
    lanesGroup: '三路按需绘制（命中切片即跳过）',
    eFrame: ['frame', '未旋转矩形 · 形状定义出图元'],
    eContent: ['content', 'sourceLineIndex 反查样式 · 裁区'],
    eLabels: ['labels[i]', 'rect + centerOffset · pin 引线'],
    decouple: ['布局与外观解耦', '改色复用 layout · 仅重算 content'],
    outGroup: 'emitNodeOutput 组装',
    grouping: ['条件分组包装', 'rotated || text → GroupPrimitive'],
    bounds: ['双通道 bounds', '主体四角含 shadow · 标签外接点'],
    output: ['NodeEmitOutput', 'primitives + bounds'],
  },
  en: {
    entry: ['emitNode', 'canon · layout · prep?'],
    hitEmitAll: ['emit.overall hit', 'Skip 3 lanes & bounds assembly'],
    lanesGroup: '3-lane emission (skip on slice hit)',
    eFrame: ['frame', 'Unrotated rect · shape primitives'],
    eContent: ['content', 'sourceLineIndex lookup · clip'],
    eLabels: ['labels[i]', 'rect + centerOffset · pin leader'],
    decouple: ['Style decoupling', 'Color edits reuse layout, re-emit content'],
    outGroup: 'emitNodeOutput assembly',
    grouping: ['Conditional group', 'rotated || text → GroupPrimitive'],
    bounds: ['Dual-entry bounds', 'Body corners + shadow · label extents'],
    output: ['NodeEmitOutput', 'primitives + bounds'],
  },
};
