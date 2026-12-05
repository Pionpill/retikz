import type { Lang } from '@/i18n';

export const pathFlowI18n = {
  zh: {
    ir: ['IRPath', '步骤 · 装饰与样式'],
    resolveCtx: ['PathResolveContext', '默认配置 · 主题 · 注册表'],
    resolve: ['resolvePath', '策略校验 · 绑定定义'],
    resolution: ['PathResolution', '规范化配置 + 定义'],
    compileCtx: ['PathCompileContext', '目标求值 · 测量 · 资源登记'],
    bind: ['bindPathTargets', '解析七类步骤目标'],
    emit: ['emitDefinedPath', '宿主协议 / emitStroke'],
    compiled: ['CompiledPath', '目标 · 图元与分片'],
    prepared: ['PreparedPathCompilation', '跳过 targets / stroke / emit'],
  },
  en: {
    ir: ['IRPath', 'Steps, marks & style'],
    resolveCtx: ['PathResolveContext', 'Defaults · theme · registries'],
    resolve: ['resolvePath', 'Policy · bind provider'],
    resolution: ['PathResolution', 'Canonical + definition'],
    compileCtx: ['PathCompileContext', 'Targets · measure · paints'],
    bind: ['bindPathTargets', 'Bind 7 target forms'],
    emit: ['emitDefinedPath', 'Host / emitStroke'],
    compiled: ['CompiledPath', 'Targets, primitives & slices'],
    prepared: ['PreparedPathCompilation', 'Skip targets / stroke / emit'],
  },
} as const satisfies Record<Lang, Record<string, readonly [string, string]>>;
