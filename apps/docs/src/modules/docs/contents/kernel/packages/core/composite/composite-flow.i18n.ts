import type { Lang } from '@/i18n';

export const compositeFlowI18n = {
  zh: {
    bind: ['bindComposite', '按 namespace/type 查注册表'],
    resolve: ['resolveComposite', '领域 Schema 校验与默认值'],
    ctx: ['CompositeCompileContext', 'proposal · measure/layout · replay · binding'],
    callback: ['definition.compile', '返回 children / patches 或 contribution'],
    runtime: ['Reconciler 事务执行器', '隔离试算工作区 · preflight · 提交'],
  },
  en: {
    bind: ['bindComposite', 'Look up namespace/type in registry'],
    resolve: ['resolveComposite', 'Domain Schema parse & defaults'],
    ctx: ['CompositeCompileContext', 'proposal · measure/layout · replay · binding'],
    callback: ['definition.compile', 'Returns children / patches or contribution'],
    runtime: ['Reconciler executor', 'Isolated probe workspace · preflight · commit'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
