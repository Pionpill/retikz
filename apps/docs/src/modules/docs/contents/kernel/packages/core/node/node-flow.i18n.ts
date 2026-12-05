import type { Lang } from '@/i18n';

export const nodeFlowI18n = {
  zh: {
    resolve: ['resolveNode', '缩放折入 · 绑定 Shape/Boundary'],
    measure: ['measureNodeBody', '正文折行 · 形状宽度反馈'],
    layout: ['layoutNode', '三层盒 · 锚点平移 · 标签放置'],
    emit: ['emitNode', 'shape / content / label 图元'],
    compiled: ['CompiledNode', '几何查询 + 图元与边界贡献'],
    prepared: ['PreparedNodeCompilation', '可跳过 content / shape / placement / labels / emit'],
  },
  en: {
    resolve: ['resolveNode', 'Fold scale · bind Shape/Boundary'],
    measure: ['measureNodeBody', 'Wrap text · shape width feedback'],
    layout: ['layoutNode', '3-layer box · anchor shift · labels'],
    emit: ['emitNode', 'shape / content / label primitives'],
    compiled: ['CompiledNode', 'Query geometry + primitives & bounds'],
    prepared: ['PreparedNodeCompilation', 'Skip content / shape / placement / labels / emit'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
