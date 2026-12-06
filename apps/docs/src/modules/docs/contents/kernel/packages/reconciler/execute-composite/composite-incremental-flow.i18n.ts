import type { Lang } from '@/i18n';

/** 增量会话中复合状态与局部输出整体流程图的双语文本 */
export const compositeIncrementalFlowI18n = {
  zh: {
    baseline: ['核对上轮已提交基线', '同实例 · 同定义 · 位置兼容'],
    prevSlot: ['上轮 memoSlot', '已提交 memo · declarations 基线'],
    callback: ['执行 compile(ir, ctx, memo)', '注入 memo 与 ctx.canPatch'],
    outputGroup: '组件输出路径（二选一）',
    fullOut: ['返回完整 children', '按 key 构建新 CompositeOutputList'],
    patchOut: ['返回 { patches }', '基于基线按 key / id 局部修补'],
    commit: ['依赖核对并提交新基线', '仅提交成功后晋升新 memo 与输出树'],
  },
  en: {
    baseline: ['Verify Committed Baseline', 'Same instance · definition · position'],
    prevSlot: ['Previous memoSlot', 'Committed memo · declarations baseline'],
    callback: ['Run compile(ir, ctx, memo)', 'Inject memo & ctx.canPatch'],
    outputGroup: 'Output Path (Mutually Exclusive)',
    fullOut: ['Return full children', 'Build new CompositeOutputList by key'],
    patchOut: ['Return { patches }', 'Patch baseline by key / id'],
    commit: ['Check Deps & Commit Baseline', 'Promote next memo & tree on commit'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
