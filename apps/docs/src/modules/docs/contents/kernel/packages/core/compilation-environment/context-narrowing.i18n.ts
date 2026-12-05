import type { Lang } from '@/i18n';

/** 编译上下文投影与内部窄化图的多语言文本 */
export const contextNarrowingI18n: Record<
  Lang,
  {
    runtime: readonly [string, string];
    resolveCtx: readonly [string, string];
    resolve: readonly [string, string];
    compileCtx: readonly [string, string];
    layout: readonly [string, string];
    emit: readonly [string, string];
    project: string;
    canon: string;
    layoutOverall: string;
  }
> = {
  zh: {
    runtime: ['CompileRuntime', 'Reconciler 持有的宽环境与状态'],
    resolveCtx: ['XxxResolveContext', '注册表 · 继承 · 默认配置'],
    resolve: ['resolveXxx', '输出 Canonical* / Resolution'],
    compileCtx: ['XxxCompileContext', '定位 · 度量 · 边界 · 资源 · 诊断'],
    layout: ['layoutXxx', "Omit<..., 'round' | 'registerPaint'>"],
    emit: ['emitXxx', "Pick<..., 'round' | 'registerPaint'>"],
    project: '投影',
    canon: 'canon',
    layoutOverall: 'layout.overall',
  },
  en: {
    runtime: ['CompileRuntime', 'Broad context & state in Reconciler'],
    resolveCtx: ['XxxResolveContext', 'registries · inheritance · defaults'],
    resolve: ['resolveXxx', 'outputs Canonical* / Resolution'],
    compileCtx: ['XxxCompileContext', 'position · measure · boundary · paint'],
    layout: ['layoutXxx', "Omit<..., 'round' | 'registerPaint'>"],
    emit: ['emitXxx', "Pick<..., 'round' | 'registerPaint'>"],
    project: 'project',
    canon: 'canon',
    layoutOverall: 'layout.overall',
  },
};
