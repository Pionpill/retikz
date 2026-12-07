import type { Lang } from '@/i18n';

/** WeaveTransaction 契约 Block 图的双语描述 */
export const weaveTransactionBlockI18n: Record<
  Lang,
  {
    txDesc: string;
    copyDesc: string;
    lifecycleTitle: string;
    lifecycleDesc: string;
    commitDesc: string;
    finishDesc: string;
    rollbackDesc: string;
  }
> = {
  zh: {
    txDesc: '单批状态隔离、写时浅拷贝与三段提交恢复',
    copyDesc: '同批首次写入容器属性时按类型浅拷贝，成员仍共享',
    lifecycleTitle: 'phase 状态机',
    lifecycleDesc: 'preparing → committed → closed',
    commitDesc: '校验全部触及条目已编译，切换 current = pending 并保留 previous',
    finishDesc: '目标提交成功后清空 previous，移出 activeRoots 并切为 closed',
    rollbackDesc: '按 previous 恢复旧 current，清空 pending 并移出 activeRoots',
  },
  en: {
    txDesc: 'Per-batch isolation, copy-on-write & 3-phase commit',
    copyDesc: 'Shallow-copies outer containers on first write in batch',
    lifecycleTitle: 'phase Lifecycle',
    lifecycleDesc: 'preparing → committed → closed',
    commitDesc: 'Verify all touched entries compiled, swap current = pending, keep previous',
    finishDesc: 'After target commits, clear previous, release activeRoots → closed',
    rollbackDesc: 'Restore prior current from previous, clear pending, release activeRoots',
  },
};
