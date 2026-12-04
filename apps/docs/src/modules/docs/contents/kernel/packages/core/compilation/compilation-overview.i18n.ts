import type { Lang } from '@/i18n';

export const compilationOverviewI18n = {
  zh: {
    ir: ['IR 实体声明', 'IRNode / IRPath / IRScope / …'],
    resolve: ['resolveXxx', '合并继承 · 绑定能力'],
    canon: ['Canonical / Resolution', '内部规范化结构与能力绑定'],
    compile: ['compileXxx', '测量 · 布局 · 几何 · 图元'],
    compiled: ['CompiledXxx', '查询几何 + 局部图元与边界'],
    caller: ['调用方（如 Reconciler）注入', '窄上下文 + 可选 Prepared* 切片'],
  },
  en: {
    ir: ['IR Entity', 'IRNode / IRPath / IRScope / …'],
    resolve: ['resolveXxx', 'Merge defaults · bind definitions'],
    canon: ['Canonical / Resolution', 'Normalized internal data & bindings'],
    compile: ['compileXxx', 'Measure · layout · geometry · emit'],
    compiled: ['CompiledXxx', 'Query geometry + primitives & bounds'],
    caller: ['Injected by caller (e.g. Reconciler)', 'Narrow context + optional Prepared* slices'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
