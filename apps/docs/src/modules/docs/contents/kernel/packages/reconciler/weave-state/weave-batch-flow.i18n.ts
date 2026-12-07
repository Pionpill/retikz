/** Weave 批次编辑事务主链流程图的双语标签 */
export const weaveBatchFlowI18n = {
  zh: {
    batch: ['接收批次编辑', 'WeaveBatch.patched'],
    stageGroup: '候选态写入与索引刷新',
    edit: ['写时浅拷贝写入 pending', 'WeaveEditor.applyPatch'],
    index: ['后缀地址与受影响集合', 'WeaveAddressIndex · WeaveTracker'],
    schedule: ['阶段复用与依赖调度', 'Reuse · WeaveTaskQueue'],
    commitGroup: '三段事务提交',
    commit: ['切换 current（保留 previous）', 'transaction.commit()'],
    finish: ['最终确认并关闭事务', 'transaction.finish()'],
    rollback: ['任一步抛错回滚恢复', 'transaction.rollback()'],
  },
  en: {
    batch: ['Receive batch edits', 'WeaveBatch.patched'],
    stageGroup: 'Candidate staging & indexing',
    edit: ['CoW write into pending', 'WeaveEditor.applyPatch'],
    index: ['Suffix index & dirty set', 'WeaveAddressIndex · WeaveTracker'],
    schedule: ['Stage reuse & scheduling', 'Reuse · WeaveTaskQueue'],
    commitGroup: 'Three-phase transaction',
    commit: ['Swap current (keep previous)', 'transaction.commit()'],
    finish: ['Finalize & close transaction', 'transaction.finish()'],
    rollback: ['Rollback on failure', 'transaction.rollback()'],
  },
} as const;
