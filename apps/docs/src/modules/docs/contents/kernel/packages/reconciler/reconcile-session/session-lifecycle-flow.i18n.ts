/** SceneReconciler 五态状态机流程图的双语标签 */
export const sessionLifecycleFlowI18n = {
  zh: {
    idle: ['空闲态（Idle）', '可读写与发起 mount / update'],
    preparing: ['准备态（Preparing）', '编译候选，read 返回旧版'],
    committing: ['提交态（Committing）', '双边切换，拒绝重入'],
    endGroup: '异常阻断与释放终态',
    broken: ['阻断态（Broken）', '回滚失败，仅允许 dispose'],
    disposed: ['已释放（Disposed）', '停止会话，清理失败可重试'],
  },
  en: {
    idle: ['Idle', 'Reads & mount / update allowed'],
    preparing: ['Preparing', 'Compiling candidate; read returns prior'],
    committing: ['Committing', 'Dual switch; re-entry rejected'],
    endGroup: 'Failure & terminal states',
    broken: ['Broken', 'Rollback failed; only dispose allowed'],
    disposed: ['Disposed', 'Session ended; retryable cleanup'],
  },
} as const;
