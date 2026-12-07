/** 复合组件求值流程图的双语标签 */
export const compositeEvalFlowI18n = {
  zh: {
    bind: ['绑定定义与深度校验', 'resolveCompositeCallable'],
    callback: ['执行组件回调', 'compile(ir, ctx, memo)'],
    probeGroup: '布局组件按需试算（可选）',
    measure: ['LRU 测量子项', 'measureChild (≤ 4096)'],
    probe: ['隔离沙箱试算', 'layoutChild → replay token'],
    preflight: ['原子预检句柄与凭证', 'preflightCompositeOutputs'],
    commit: ['分派输出与重放提交', 'outputChildren · commitCompositeReplay'],
  },
  en: {
    bind: ['Bind & depth guard', 'resolveCompositeCallable'],
    callback: ['Run compile callback', 'compile(ir, ctx, memo)'],
    probeGroup: 'Optional layout probing',
    measure: ['LRU child measure', 'measureChild (≤ 4096)'],
    probe: ['Isolated child probe', 'layoutChild → replay token'],
    preflight: ['Atomic preflight', 'preflightCompositeOutputs'],
    commit: ['Dispatch & replay commit', 'outputChildren · commitCompositeReplay'],
  },
} as const;
