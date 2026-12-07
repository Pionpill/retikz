import type { Lang } from '@/i18n';

/** 编译快照汇集与下游消费流程图的双语文本 */
export const snapshotOverviewFlowI18n = {
  zh: {
    subtree: ['子树收尾输出', '已排序 primitives · visualBounds'],
    artifactsIn: ['复合领域产物', 'JSON artifacts'],
    finalize: ['finalizeSceneCompilation', '算 viewBox · 收资源与根动画'],
    wsIn: ['工作区与追踪', 'resources · diagnostics · provenance?'],
    snapshot: ['SceneCompilationSnapshot', 'result · diagnostics · provenance?'],
    consumerGroup: '下游按需消费',
    render: ['渲染后端', '消费 result.scene 绘制'],
    host: ['宿主与增量引擎', '消费 artifacts · diagnostics · provenance'],
  },
  en: {
    subtree: ['Subtree Drawing Output', 'Sorted primitives · visualBounds'],
    artifactsIn: ['Composite Artifacts', 'JSON artifacts'],
    finalize: ['finalizeSceneCompilation', 'viewBox · resources · root animations'],
    wsIn: ['Workspace & Tracker', 'resources · diagnostics · provenance?'],
    snapshot: ['SceneCompilationSnapshot', 'result · diagnostics · provenance?'],
    consumerGroup: 'Downstream Consumers',
    render: ['Render Backend', 'Draws from result.scene'],
    host: ['Host & Incremental', 'Reads artifacts · diagnostics · provenance'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
