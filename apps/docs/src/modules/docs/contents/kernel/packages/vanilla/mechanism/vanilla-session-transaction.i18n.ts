import type { Lang } from '@/i18n';

type Pair = readonly [string, string];

type VanillaSessionTransactionI18n = Readonly<{
  mutate: Pair;
  prepare: Pair;
  publish: Pair;
  rollback: Pair;
  diagnostics: Pair;
  hostSync: Pair;
  edgeSuccess: string;
  edgeFailure: string;
  edgeLogError: string;
  edgeSubError: string;
  edgeHostSync: string;
}>;

export const vanillaSessionTransactionI18n: Record<Lang, VanillaSessionTransactionI18n> = {
  zh: {
    mutate: ['变更入口', 'replace / update / updateTarget'],
    prepare: ['预备与提交', 'normalize? / Reconciler / commit'],
    publish: ['发布新帧 current', '通知 subscribe 订阅者'],
    rollback: ['保留旧帧并回滚', '还原动画 / 事件表与目标'],
    diagnostics: ['diagnostics()', 'normalize / publish / subscribe'],
    hostSync: ['SceneView 宿主同步', '更新尺寸与动效监听'],
    edgeSuccess: '提交成功',
    edgeFailure: '异常中断',
    edgeLogError: '记录诊断',
    edgeSubError: '异常不回滚',
    edgeHostSync: '发布后执行',
  },
  en: {
    mutate: ['Mutation entry', 'replace / update / updateTarget'],
    prepare: ['Prepare & commit', 'normalize? / Reconciler / commit'],
    publish: ['Publish current', 'Notify subscribe listeners'],
    rollback: ['Keep previous frame', 'Restore animation / handlers'],
    diagnostics: ['diagnostics()', 'normalize / publish / subscribe'],
    hostSync: ['SceneView host sync', 'Resize & motion listener'],
    edgeSuccess: 'Committed',
    edgeFailure: 'Throws',
    edgeLogError: 'Record',
    edgeSubError: 'Error (kept)',
    edgeHostSync: 'After publish',
  },
};
