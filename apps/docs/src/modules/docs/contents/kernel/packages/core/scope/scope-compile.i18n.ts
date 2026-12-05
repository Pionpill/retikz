import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** Scope 编译求值 Block 流程图的多语言文本 */
export const scopeCompileI18n: Record<
  Lang,
  {
    canonDesc: string;
    ctxDesc: string;
    prepDesc: string;
    csDesc: string;
    csBody: ReadonlyArray<FunctionBodyItem<never>>;
    layoutDesc: string;
    layoutBody: ReadonlyArray<FunctionBodyItem<never>>;
    emitDesc: string;
    emitBody: ReadonlyArray<FunctionBodyItem<never>>;
    outDesc: string;
  }
> = {
  zh: {
    canonDesc: '子树执行前冻结的规范作用域',
    ctxDesc: '有序子布局、定位求值与裁剪登记',
    prepDesc: '调用方注入的可复用分片',
    csDesc: '编排自身布局与分组输出，不递归子树',
    csBody: [
      { id: 'sc-layout', label: 'layoutScope', value: '命中 overall 跳过；否则补算包络与变换' },
      { id: 'sc-emit', label: 'emitScope', value: '命中 overall 跳过；否则登记裁剪并组属性' },
      '透出 shape / boundary 供外部连接具名包络',
    ],
    layoutDesc: '按片补算准备态、包络与最终数值变换',
    layoutBody: [
      { label: 'prepareScopePlacement', value: 'placement 缺失时冻结前置变换' },
      { label: 'layoutScopeEnvelope', value: '聚合矩形极值或最小包围圆' },
      { label: 'lowerScopePlacementTransforms', value: '结合包络求值 pivot 与 selfAnchor' },
    ],
    emitDesc: '按片登记裁剪并产出无 children 的分组属性',
    emitBody: [
      { label: 'registerClipPath / registerClip', value: '优先登记 resolvedClipPath，否则登记 canon.clip' },
      '拼装 id / meta / transforms / clipRef / animations',
    ],
    outDesc: '包络能力、最终变换与分组属性',
  },
  en: {
    canonDesc: 'Normalized scope frozen before traversal',
    ctxDesc: 'Child layouts, positioning & clip registration',
    prepDesc: 'Caller-supplied reusable slices',
    csDesc: 'Orchestrate own layout & emit without recursion',
    csBody: [
      { id: 'sc-layout', label: 'layoutScope', value: 'Skip overall; else envelope & transforms' },
      { id: 'sc-emit', label: 'emitScope', value: 'Skip overall; else clip & group attrs' },
      'Expose shape / boundary for envelope links',
    ],
    layoutDesc: 'Fill missing prep, envelope & numeric transforms',
    layoutBody: [
      { label: 'prepareScopePlacement', value: 'Freeze pre-transforms when placement missing' },
      { label: 'layoutScopeEnvelope', value: 'Compute rect extremes or min circle' },
      { label: 'lowerScopePlacementTransforms', value: 'Resolve pivot & selfAnchor with envelope' },
    ],
    emitDesc: 'Register clip & build child-free group attrs',
    emitBody: [
      { label: 'registerClipPath / registerClip', value: 'Prefer resolvedClipPath, else canon.clip' },
      'Assemble id / meta / transforms / clipRef / anims',
    ],
    outDesc: 'Envelope bindings, transforms & group attrs',
  },
};
