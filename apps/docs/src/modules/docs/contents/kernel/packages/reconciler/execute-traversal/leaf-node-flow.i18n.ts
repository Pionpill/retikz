import type { Lang } from '@/i18n';

/** Node 叶子组装流程图的双语文本 */
export const leafNodeFlowI18n = {
  zh: {
    resolve: ['resolveNode', '合并样式主题 · 绑定形状连接面'],
    rtRead: ['读 runtime.context', 'registries · layout · theme'],
    compile: ['compileNode', '测字排版 · 算几何 · 发射图元'],
    wsIo: ['读写 runtime.state', 'text · paint/clip · boundary'],
    assembleGroup: 'assembleNode 多路回填',
    writeNs: ['投影并发布名称', 'namespaceStack · publications'],
    writeDraw: ['写入绘制与层级', 'primitives · zIndexMap · bounds'],
    writeLayout: ['汇入布局与对齐', 'geometries · allocations · guides'],
  },
  en: {
    resolve: ['resolveNode', 'Merge theme/defaults · bind shape'],
    rtRead: ['Read runtime.context', 'registries · layout · theme'],
    compile: ['compileNode', 'Measure text · layout · emit primitives'],
    wsIo: ['Read/Write runtime.state', 'text · paint/clip · boundary'],
    assembleGroup: 'assembleNode Multi-Channel Writeback',
    writeNs: ['Project & Register Names', 'namespaceStack · publications'],
    writeDraw: ['Write Primitives & Bounds', 'primitives · zIndexMap · bounds'],
    writeLayout: ['Feed Envelopes & Guides', 'geometries · allocations · guides'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
