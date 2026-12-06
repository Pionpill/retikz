import type { Lang } from '@/i18n';

/** 提交目标、诊断与错误契约 Block 图的多语言文本 */
export const commitContractI18n: Record<
  Lang,
  {
    targetDesc: string;
    prepDesc: string;
    diagDesc: string;
    errDesc: string;
  }
> = {
  zh: {
    targetDesc: '由 Render 或宿主实现的单一提交目标',
    prepDesc: '单次提交准备后返回的提交、回滚与释放句柄',
    diagDesc: '事后隔离收集的非致命诊断条目',
    errDesc: '同步抛出的结构化 Reconciler 错误码',
  },
  en: {
    targetDesc: 'Single commit target implemented by Render or host',
    prepDesc: 'Commit, rollback & release handle returned by prepare',
    diagDesc: 'Isolated non-fatal diagnostic record queued post-commit',
    errDesc: 'Stable error codes for synchronous failures',
  },
};
