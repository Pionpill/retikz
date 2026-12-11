import type { Lang } from '@/i18n';

/** 一次布局事务主链与丢弃分支的双语文案 */
export const transactionFlowI18n = {
  zh: {
    parse: ['解析输入', 'Definition / schema'],
    probe: ['测量候选', 'layoutChild'],
    solve: ['求解与选择', '行 / 槽位 / 平移'],
    unused: ['未选候选', '丢弃，无副产物'],
    replay: ['回放选中候选', 'replay'],
    publish: ['发布结果', 'Scene + artifacts'],
  },
  en: {
    parse: ['Parse input', 'Definition / schema'],
    probe: ['Probe candidates', 'layoutChild'],
    solve: ['Solve & select', 'Lines / slots / offsets'],
    unused: ['Unused candidates', 'Dropped, no side effects'],
    replay: ['Replay selected', 'replay'],
    publish: ['Publish result', 'Scene + artifacts'],
  },
} satisfies Record<Lang, Record<string, readonly [string, string]>>;
