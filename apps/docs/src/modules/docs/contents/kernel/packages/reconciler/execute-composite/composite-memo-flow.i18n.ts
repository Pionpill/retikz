import type { Lang } from '@/i18n';

/** memo 跨轮继承与提交晋升流程图的双语文本 */
export const compositeMemoFlowI18n = {
  zh: {
    check: ['核对 memo 继承资格', '同实例 · 同定义 · 上轮已提交'],
    reset: ['首帧或 replace 整图替换', '传入 memo = undefined'],
    resetLabel: '不满足',
    pass: ['传入上轮 memo', 'compile(ir, ctx, prevMemo)'],
    stage: ['暂存本轮返回 memo', '仅保存在候选槽 · 不写 Scene'],
    promote: ['事务提交后正式生效', '回滚或失败则直接丢弃'],
  },
  en: {
    check: ['Check memo Eligibility', 'Same instance · def · committed'],
    reset: ['Initial Mount or replace', 'Pass memo = undefined'],
    resetLabel: 'Ineligible',
    pass: ['Pass Prior memo', 'compile(ir, ctx, prevMemo)'],
    stage: ['Stage Returned memo', 'Candidate slot only · never in Scene'],
    promote: ['Promote on Batch Commit', 'Discarded if batch fails or aborts'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
