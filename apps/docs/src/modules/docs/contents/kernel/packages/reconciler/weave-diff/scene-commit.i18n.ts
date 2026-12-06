import type { Lang } from '@/i18n';

/** SceneCommit 与 SceneOutputPatch 契约 Block 图的多语言文本 */
export const sceneCommitI18n: Record<
  Lang,
  {
    outputDesc: string;
    commitDesc: string;
    patchDesc: string;
    bindingDesc: string;
  }
> = {
  zh: {
    outputDesc: '按作者隔离的基线表与双向绘制序索引',
    commitDesc: '交付给保留式渲染目标的提交消息',
    patchDesc: '相对 baseRevision 的 7 类有序变更',
    bindingDesc: '独立于数组下标的图元身份与语义归属',
  },
  en: {
    outputDesc: 'Per-author baselines & doubly-linked order index',
    commitDesc: 'Commit message delivered to retained render targets',
    patchDesc: '7 ordered patch ops relative to baseRevision',
    bindingDesc: 'Index-independent primitive identity & owner',
  },
};
