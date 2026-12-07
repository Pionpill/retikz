import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Node 阶段复用契约 Block 图的多语言文本 */
export const weaveNodeReuseI18n: Record<
  Lang,
  {
    execDesc: string;
    execBody: ReadonlyArray<FunctionBodyItem<never>>;
    compDesc: string;
    compBody: ReadonlyArray<FunctionBodyItem<never>>;
    prepDesc: string;
  }
> = {
  zh: {
    execDesc: 'Node 三层复用协调与资源回灌入口',
    execBody: [
      { label: 'keepLabels', value: '仅改 fill 且非对比字色时沿用旧标签 canon' },
      { label: 'canRetain + refs', value: '无旧诊断且 canon/上下文/引用全匹配则整体复用' },
      { id: 'wnr-call', label: 'compileWeaveNode', value: '整体未命中时挑选有效切片进入部分重编' },
    ],
    compDesc: '按测量、布局与发射边界挑选复用切片',
    compBody: [
      { label: 'layout changed', value: '仅复用 content/frame 与未变标签的 measurement' },
      { label: 'layout intact', value: '复用主体 layout、未变标签与未变 frame/content 图元' },
      { label: 'restoreDrawing', value: '只把复用图元引用到的资源回灌进当前工作区' },
    ],
    prepDesc: '交给 Core compileNode 的局部预计算切片',
  },
  en: {
    execDesc: 'Node 3-layer reuse & resource restore entry',
    execBody: [
      { label: 'keepLabels', value: 'Reuse label canon on fill-only non-contrast edits' },
      { label: 'canRetain + refs', value: 'Full short-circuit with 0 diagnostics & full match' },
      { id: 'wnr-call', label: 'compileWeaveNode', value: 'Select surviving slices for partial recompile' },
    ],
    compDesc: 'Selects reusable measurement, layout & emit slices',
    compBody: [
      { label: 'layout changed', value: 'Reuse content/frame & unchanged label measurements' },
      { label: 'layout intact', value: 'Reuse body layout, unchanged labels & frame/content emits' },
      { label: 'restoreDrawing', value: 'Restore only resources referenced by reused emits' },
    ],
    prepDesc: 'Partial precomputed slices passed to Core compileNode',
  },
};
