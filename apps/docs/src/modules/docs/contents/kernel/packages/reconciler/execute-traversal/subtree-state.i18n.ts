import type { Lang } from '@/i18n';

/** SubtreeCompileState 与 SubtreeCompilation 契约 Block 图双语文本 */
export const subtreeStateI18n = {
  zh: {
    stateDesc: '当前子树遍历期间的可变输出通道与延迟队列',
    compDesc: '经 finish() 回填、排序与归并后的子树编译产物',
  },
  en: {
    stateDesc: 'Mutable output channels and deferred queue during traversal',
    compDesc: 'Finalized subtree output after backfill, sorting & merging',
  },
} as const satisfies Record<Lang, Record<string, string>>;
