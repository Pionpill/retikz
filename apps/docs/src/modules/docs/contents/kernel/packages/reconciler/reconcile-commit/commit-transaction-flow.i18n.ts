/** 两阶段提交与双边回滚流程图的双语标签 */
export const commitTransactionFlowI18n = {
  zh: {
    prepare: ['阶段 1：目标准备', 'commitTarget.prepare(SceneCommit)'],
    commit: ['阶段 2：切 Committing 并双边提交', 'weaveUpdate.commit → targetCommit.commit'],
    finalize: ['确认 Weave、切换 current 与预热', 'weaveUpdate.finish · swap current'],
    cleanup: ['释放临时句柄并派发警告/观测', 'targetCommit.dispose · onWarn · trace'],
    failGroup: '异常回滚与阻断兜底',
    rollback: ['双边 rollback 并释放', 'targetCommit.rollback · weaveUpdate.rollback'],
    broken: ['恢复亦抛错：切入 Broken', 'ReconcilerStatus.Broken'],
  },
  en: {
    prepare: ['Phase 1: target prepare', 'commitTarget.prepare(SceneCommit)'],
    commit: ['Phase 2: Committing & dual commit', 'weaveUpdate.commit → targetCommit.commit'],
    finalize: ['Finalize Weave, swap & warmup', 'weaveUpdate.finish · swap current'],
    cleanup: ['Dispose handle & dispatch hooks', 'targetCommit.dispose · onWarn · trace'],
    failGroup: 'Failure rollback & guard',
    rollback: ['Dual rollback & release', 'targetCommit.rollback · weaveUpdate.rollback'],
    broken: ['Recovery throws: enter Broken', 'ReconcilerStatus.Broken'],
  },
} as const;
