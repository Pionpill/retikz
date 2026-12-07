import type { Lang } from '@/i18n';

/** 运行环境分层契约 Block 图的多语言文本 */
export const runtimeContractI18n: Record<
  Lang,
  {
    rtDesc: string;
    sharedDesc: string;
    execCtxDesc: string;
    stateDesc: string;
    execStateDesc: string;
    wsDesc: string;
    compDesc: string;
  }
> = {
  zh: {
    rtDesc: '单次根编译持有的完整运行环境',
    sharedDesc: '会话内跨次复用的规则与宿主能力',
    execCtxDesc: '每次执行按当前场景派生的输入环境',
    stateDesc: '按共享与隔离边界拆分的可变状态',
    execStateDesc: '当前树遍历独占的名称、变换与来源',
    wsDesc: '当前计算独占的几何缓存、资源与诊断',
    compDesc: '根编译与子试算共享的缓存和事务凭证',
  },
  en: {
    rtDesc: 'Complete runtime environment for one root compile',
    sharedDesc: 'Cross-pass rules and host services in a session',
    execCtxDesc: 'Per-run inputs derived from the current scene',
    stateDesc: 'Mutable state split by isolation lifetime',
    execStateDesc: 'Per-traversal namespaces, transforms & origin',
    wsDesc: 'Per-pass boundary caches, resources & diagnostics',
    compDesc: 'Measurement cache & probe tokens shared across probes',
  },
};
