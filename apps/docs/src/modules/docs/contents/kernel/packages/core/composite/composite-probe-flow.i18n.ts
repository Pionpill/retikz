import type { Lang } from '@/i18n';

export type CompositeProbeFlowCopy = {
  entry: readonly [string, string];
  probeGroup: string;
  measure: readonly [string, string];
  layout: readonly [string, string];
  failRaise: readonly [string, string];
  queryTargets: readonly [string, string];
  probed: readonly [string, string];
  commitGroup: string;
  replay: readonly [string, string];
  createScope: readonly [string, string];
  output: readonly [string, string];
};

export const compositeProbeFlowI18n: Record<Lang, CompositeProbeFlowCopy> = {
  zh: {
    entry: ['compile(ir, ctx)', '按 proposal 探索子布局'],
    probeGroup: '隔离试算（不污染正式输出）',
    measure: ['measureChild', '仅查单轴尺寸 · 无令牌'],
    layout: ['layoutChild', '完整试算 → 边界 · 对齐线 · 令牌'],
    failRaise: ['failed 分支', '更换候选或 raise(failure) 上抛'],
    queryTargets: ['resolvePathTargets', '多次读取目标点 · 不消耗令牌'],
    probed: ['ProbeResult', 'resolved 试算结果令牌'],
    commitGroup: '选中落地（单次消费令牌）',
    replay: ['replay(result, wrapper?)', '附加数值变换/裁剪 · 单次放置'],
    createScope: ['createScope(props, children)', '需继承/主题/命名空间时'],
    output: ['children[]', '提交给宿主输出'],
  },
  en: {
    entry: ['compile(ir, ctx)', 'Explore child layouts'],
    probeGroup: 'Isolated probing',
    measure: ['measureChild', 'Axis size only · no token'],
    layout: ['layoutChild', 'Full layout → bounds · guides · token'],
    failRaise: ['failed branch', 'Try another candidate or raise()'],
    queryTargets: ['resolvePathTargets', 'Repeatable point query · keeps token'],
    probed: ['ProbeResult', 'resolved opaque replay token'],
    commitGroup: 'Commit output (single-use)',
    replay: ['replay(result, wrapper?)', 'Numeric transforms/clip · once'],
    createScope: ['createScope(props, children)', 'Full inheritance/theme/namespace'],
    output: ['children[]', 'Hand to host commit'],
  },
};
