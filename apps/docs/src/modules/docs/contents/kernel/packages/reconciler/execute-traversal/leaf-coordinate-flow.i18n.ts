import type { Lang } from '@/i18n';

/** Coordinate 叶子组装流程图的双语文本 */
export const leafCoordinateFlowI18n = {
  zh: {
    resolve: ['resolveCoordinate → compileCoordinate', '解析相对定位 · 算出局部点'],
    rtRead: ['读 runtime', 'context.layout · namespaceStack · transform'],
    project: ['scopeTransformComposer.apply', '将局部点投影为全局坐标'],
    assembleGroup: 'assembleCoordinate 回填（无图元）',
    writeNs: ['发布具名锚点', 'namespaceStack.register · publications'],
    writeGeo: ['汇入单点包络与占位', 'geometries · allocations'],
  },
  en: {
    resolve: ['resolveCoordinate → compileCoordinate', 'Resolve relative ref · local point'],
    rtRead: ['Read runtime', 'context.layout · namespaceStack · transform'],
    project: ['scopeTransformComposer.apply', 'Project local point to global space'],
    assembleGroup: 'assembleCoordinate (No Primitives)',
    writeNs: ['Publish Named Anchor', 'namespaceStack.register · publications'],
    writeGeo: ['Feed Point Geometry & Layout', 'geometries · allocations'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
