import type { Lang } from '@/i18n';

/** Path 叶子占位入队、延迟求值与原位回填流程图的双语文本 */
export const leafPathFlowI18n = {
  zh: {
    queue: ['1. queuePathChild', '写 PATH_PLACEHOLDER · 入队 paths'],
    queueIo: ['捕获上下文与动画', 'resolvePathAnimations · 存 chain/theme'],
    evalGroup: '2. flushPendingPathEmissions',
    phase: ['恢复来源并切只读阶段', "withWarningOccurrence · setPhase('resolving')"],
    compile: ['resolvePath → compilePath', 'canDrawLiteralPath 快路径或查锚点'],
    evalRt: ['访问 runtime 全部服务', 'namespaceStack · boundaryStore · paint/clip'],
    backfill: ['3. assemblePaths 原位回填', '替换占位符 · 写 zIndex/bounds/allocations'],
  },
  en: {
    queue: ['1. queuePathChild', 'Push PATH_PLACEHOLDER · enqueue paths'],
    queueIo: ['Capture Context & Animations', 'resolvePathAnimations · save chain/theme'],
    evalGroup: '2. flushPendingPathEmissions',
    phase: ['Restore Origin & Read-Only Phase', "withWarningOccurrence · setPhase('resolving')"],
    compile: ['resolvePath → compilePath', 'canDrawLiteralPath fast path or anchors'],
    evalRt: ['Access runtime Services', 'namespaceStack · boundaryStore · paint/clip'],
    backfill: ['3. assemblePaths In-Place Backfill', 'Splice slot · write zIndex/bounds/allocations'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
