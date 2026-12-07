import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** 产物快照与来源拓扑契约 Block 图的多语言文本 */
export const provenanceContractI18n: Record<
  Lang,
  {
    snapDesc: string;
    trackerDesc: string;
    topoDesc: string;
    topoBody: ReadonlyArray<FunctionBodyItem<never>>;
  }
> = {
  zh: {
    snapDesc: '整图收尾交付的冻结快照',
    trackerDesc: '单次编译内记录声明与图元的映射',
    topoDesc: '把版本无关来源绑定为带 revision 的拓扑',
    topoBody: [
      { label: 'createSceneBindingResolver', value: '将候选路径模板中的 null 段替换为当前 revision' },
      { label: 'occurrences → topology', value: '产出 identity、semanticOwner、parent 与 primitivePath' },
    ],
  },
  en: {
    snapDesc: 'Frozen snapshot emitted by scene finalization',
    trackerDesc: 'Maps declarations to emitted primitives per compile',
    topoDesc: 'Binds revision-agnostic provenance to a commit revision',
    topoBody: [
      { label: 'createSceneBindingResolver', value: 'Replaces null candidate segments with the active revision' },
      { label: 'occurrences → topology', value: 'Produces identity, semanticOwner, parent & primitivePath' },
    ],
  },
};
