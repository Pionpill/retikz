import type { Lang } from '@/i18n';

export const reconcilerPackageOverviewI18n = {
  zh: {
    coreDesc: '提供 IR/Scene 契约、单元素编译阶段与 Composite 协议',
    coreIr: 'IRScene 与 Scene',
    coreComposite: 'Composite 试算协议',
    coreStage: '无状态编译阶段',
    recDesc: '全量编排、Weave 增量复用与事务式会话发布',
    modulesTitle: 'Modules · 三层架构',
    exportsTitle: 'Exports · 根入口导出',
    depsTitle: 'Dependencies · 上游依赖',
    modExecute: '整树遍历与快照组装',
    modWeave: '阶段复用与补丁 diff',
    modReconcile: '会话控制与原子提交',
    weaveDesc: '子模块：增量复用与场景补丁',
    reconcileDesc: '子模块：会话控制与原子提交',
  },
  en: {
    coreDesc: 'IR/Scene contracts, element stages & Composite protocol',
    coreIr: 'IRScene & Scene',
    coreComposite: 'Composite protocol',
    coreStage: 'Stateless stages',
    recDesc: 'Full scheduling, Weave incremental reuse & session commits',
    modulesTitle: 'Modules',
    exportsTitle: 'Exports (root entry)',
    depsTitle: 'Dependencies',
    modExecute: 'Traversal & snapshots',
    modWeave: 'Stage reuse & diff',
    modReconcile: 'Sessions & 2PC commit',
    weaveDesc: 'Sub-module: incremental reuse & patches',
    reconcileDesc: 'Sub-module: session & atomic commit',
  },
} as const satisfies Record<Lang, Record<string, string>>;
