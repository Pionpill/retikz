import type { Lang } from '@/i18n';

export const nodeFlowI18n = {
  zh: {
    ir: ['IRNode', '作者稀疏输入'],
    resolveCtx: ['NodeResolveContext', '默认配置 · 主题 · 注册表'],
    resolve: ['resolveNode', '缩放折入 · 绑定形状'],
    canon: ['CanonicalNode', '标准化配置'],
    compileCtx: ['NodeCompileContext', '文本测量 · 定位 · 资源登记'],
    layout: ['layoutNode', '测量 · 三层盒 · 锚点'],
    emit: ['emitNode', 'frame / content / label'],
    compiled: ['CompiledNode', '几何查询 + 图元'],
    prepared: ['PreparedNodeCompilation', '复用预计算，跳过子步骤'],
  },
  en: {
    ir: ['IRNode', 'Sparse input'],
    resolveCtx: ['NodeResolveContext', 'Defaults · theme · registries'],
    resolve: ['resolveNode', 'Fold scale · bind shape'],
    canon: ['CanonicalNode', 'Normalized config'],
    compileCtx: ['NodeCompileContext', 'Measure · position · paints'],
    layout: ['layoutNode', 'Measure · boxes · anchors'],
    emit: ['emitNode', 'frame / content / label'],
    compiled: ['CompiledNode', 'Geometry + primitives'],
    prepared: ['PreparedNodeCompilation', 'Reuse slices · skip steps'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
