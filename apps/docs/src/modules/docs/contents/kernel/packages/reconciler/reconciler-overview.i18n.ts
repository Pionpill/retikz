import type { Lang } from '@/i18n';

/** Reconciler 三层协作总览流程图的多语言文本 */
export const reconcilerOverviewI18n = {
  zh: {
    ir: ['IRScene / WeaveBatch', '全量声明或局部批次编辑'],
    core: ['@retikz/core', '无状态解析、布局与图元阶段'],
    execGroup: '执行与增量计算',
    exec: ['执行层（execute）', '树遍历 · 路径占位 · Composite 隔离'],
    weave: ['增量层（weave）', '条目缓存 · 依赖传播 · 补丁 diff'],
    session: ['协调会话（SceneReconciler）', '版本管理 · 两阶段原子发布'],
    snapshot: ['SceneCompilationSnapshot', '完整 Scene · artifacts · diagnostics'],
    target: ['ReconcilerCommitTarget', 'snapshot / SceneOutputPatch'],
  },
  en: {
    ir: ['IRScene / WeaveBatch', 'Full declaration or local edit batch'],
    core: ['@retikz/core', 'Stateless resolve, layout & emit stages'],
    execGroup: 'Execution & incremental work',
    exec: ['Execution (execute)', 'Traversal · path slots · Composite probes'],
    weave: ['Incremental (weave)', 'Entry cache · dependency queue · patch diff'],
    session: ['Session (SceneReconciler)', 'Revisions · two-phase atomic publish'],
    snapshot: ['SceneCompilationSnapshot', 'Full Scene · artifacts · diagnostics'],
    target: ['ReconcilerCommitTarget', 'snapshot / SceneOutputPatch'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
