import type { Lang } from '@/i18n';

/** SceneCommit、SceneOutputPatch 与 SceneRootPatch 契约 Block 图的多语言文本 */
export const sceneCommitI18n: Record<
  Lang,
  {
    outputDesc: string;
    commitDesc: string;
    rootDesc: string;
    patchDesc: string;
    bindingDesc: string;
  }
> = {
  zh: {
    outputDesc: '按作者隔离的基线表与双向绘制序索引',
    commitDesc: '交付给保留式渲染目标的提交消息',
    rootDesc: '可选根级字段变更（省略表示未变）',
    patchDesc: '相对 baseRevision 的 4 类图元变更',
    bindingDesc: '独立于数组下标的图元身份与语义归属',
  },
  en: {
    outputDesc: 'Per-author baselines & doubly-linked order index',
    commitDesc: 'Commit message delivered to retained render targets',
    rootDesc: 'Optional root-level changes (omitted if unchanged)',
    patchDesc: '4 ordered primitive ops relative to baseRevision',
    bindingDesc: 'Index-independent primitive identity & owner',
  },
};
