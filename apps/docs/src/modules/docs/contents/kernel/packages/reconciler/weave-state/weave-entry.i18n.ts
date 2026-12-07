import type { Lang } from '@/i18n';

/** WeaveEntry 与 WeaveTransaction 契约 Block 图的多语言文本 */
export const weaveEntryI18n: Record<
  Lang,
  {
    entryDesc: string;
    stateDesc: string;
    txDesc: string;
  }
> = {
  zh: {
    entryDesc: '跨更新保持对象身份的双槽条目',
    stateDesc: '节点逻辑状态（结构、依赖与阶段缓存）',
    txDesc: '单批候选隔离、按需浅拷贝与三段提交',
  },
  en: {
    entryDesc: 'Dual-slot entry with stable identity across edits',
    stateDesc: 'Logical node state (structure, deps & stage cache)',
    txDesc: 'Per-batch isolation, copy-on-write & 3-step commit',
  },
};
