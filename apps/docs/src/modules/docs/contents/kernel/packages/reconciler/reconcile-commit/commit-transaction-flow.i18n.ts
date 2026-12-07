/** 两阶段提交与双边回滚流程图的双语标签 */
export const commitTransactionFlowI18n = {
  zh: {
    prepare: ['阶段 1：目标准备', '校验补丁并暂存，不改画面'],
    commit: ['阶段 2：双边提交', '切提交态，先 Weave 后目标'],
    finalize: ['确认发布与预热', '推进基线，切换当前快照'],
    cleanup: ['释放与事后派发', '清理句柄，上报警告与观测'],
    failGroup: '异常回滚与阻断兜底',
    rollback: ['双边回滚并释放', '恢复目标与 Weave 旧版本'],
    broken: ['恢复失败：切入 Broken', '拒绝读写，仅允许释放清理'],
  },
  en: {
    prepare: ['Phase 1: target prepare', 'Stage changes without mutating host'],
    commit: ['Phase 2: dual commit', 'Enter Committing; Weave then target'],
    finalize: ['Finalize & warmup', 'Advance baseline & swap snapshot'],
    cleanup: ['Release & hooks', 'Dispose handle; dispatch warnings'],
    failGroup: 'Failure rollback & guard',
    rollback: ['Dual rollback & release', 'Revert target & Weave to prior'],
    broken: ['Recovery failed: Broken', 'Block access; allow dispose only'],
  },
} as const;
