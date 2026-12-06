import type { Lang } from '@/i18n';

/** SubtreeCompileState 收集流程图的双语文本 */
export const subtreeCollectionI18n = {
  zh: {
    init: ['创建空状态帧', '8 条数组置空初始化'],
    collectGroup: '遍历子项并分流写入',
    writeLeaf: ['Node / Coordinate', '立即写入图元、几何、发布与边界'],
    writePath: ['Path（延后求值）', 'primitives 占位 · 任务入队 paths'],
    writeNested: ['Scope / Composite', '子帧独立收集 · 收尾后合入父状态'],
    finalizeGroup: '收尾回填与归并',
    flushPaths: ['flushPendingPathEmissions', '原位展开路径占位 · 按 zIndex 排序'],
    mergeOut: ['finishDrawing / finish', '合并 visualBounds · 过滤 allocations'],
    deliver: ['交付上层消费', '并入父帧或输出 SubtreeCompilation'],
  },
  en: {
    init: ['Allocate Empty State', 'Initialize 8 empty arrays'],
    collectGroup: 'Visit Children & Route Outputs',
    writeLeaf: ['Node / Coordinate', 'Write primitives, geometries & bounds'],
    writePath: ['Path (Deferred)', 'Reserve placeholder · enqueue paths'],
    writeNested: ['Scope / Composite', 'Collect in child frame · merge upward'],
    finalizeGroup: 'Backfill & Finalize',
    flushPaths: ['flushPendingPathEmissions', 'Expand placeholders · sort by zIndex'],
    mergeOut: ['finishDrawing / finish', 'Merge visualBounds · filter allocations'],
    deliver: ['Deliver Upward', 'Merge to parent or SubtreeCompilation'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
