import type { Lang } from '@/i18n';

export type CompositeCompileFlowCopy = {
  entry: readonly [string, string];
  contrib: readonly [string, string];
  probe: readonly [string, string];
  runtime: readonly [string, string];
  emitGroup: string;
  childrenOut: readonly [string, string];
  patchesOut: readonly [string, string];
  preflight: readonly [string, string];
  output: readonly [string, string];
};

export const compositeCompileFlowI18n: Record<Lang, CompositeCompileFlowCopy> = {
  zh: {
    entry: ['definition.compile', 'proposal · evaluation · memo?'],
    contrib: ['contribution 模式', '直接返回轴向尺寸贡献，免展开整棵子树'],
    probe: ['隔离试算与查询', 'measure / layoutChild · resolvePathTargets'],
    runtime: ['绑定与派生上下文', 'runtimeInput · transferChild · withScope'],
    emitGroup: 'layout 模式输出',
    childrenOut: ['全量 children', 'replay 令牌 · createScope'],
    patchesOut: ['局部 patches + memo', '仅 canPatch 排他基线可用'],
    preflight: ['Preflight 预检', '令牌单次 · key · artifact 校验'],
    output: ['原子提交', 'Scene 子树 · 领域 artifact'],
  },
  en: {
    entry: ['definition.compile', 'proposal · evaluation · memo?'],
    contrib: ['contribution mode', 'Return axis size directly; skip full subtree'],
    probe: ['Isolated probes', 'measure / layoutChild · resolvePathTargets'],
    runtime: ['Bindings & scopes', 'runtimeInput · transferChild · withScope'],
    emitGroup: 'layout mode output',
    childrenOut: ['Full children', 'replay tokens · createScope'],
    patchesOut: ['Local patches + memo', 'Requires exclusive canPatch'],
    preflight: ['Preflight check', 'Single-use token · keys · artifact'],
    output: ['Atomic commit', 'Scene subtree · domain artifact'],
  },
};
