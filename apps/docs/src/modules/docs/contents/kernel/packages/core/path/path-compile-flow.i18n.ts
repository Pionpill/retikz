import type { Lang } from '@/i18n';

export type PathCompileFlowCopy = {
  entry: readonly [string, string];
  fastEmit: readonly [string, string];
  bind: readonly [string, string];
  prepTargets: readonly [string, string];
  bound: readonly [string, string];
  hostGroup: string;
  builtinStroke: readonly [string, string];
  customKind: readonly [string, string];
  snapshot: readonly [string, string];
  prepStroke: readonly [string, string];
  output: readonly [string, string];
};

export const pathCompileFlowI18n: Record<Lang, PathCompileFlowCopy> = {
  zh: {
    entry: ['compilePath', 'PathResolution · 上下文'],
    fastEmit: ['命中 prepared.emit', '跳过目标绑定与定义编译，直接返回缓存输出'],
    bind: ['bindPathTargets', '按 PropertyPath 绑定目标'],
    prepTargets: ['prepared.targets', '命中直接还原步骤目标'],
    bound: ['BoundPathResolution', 'canon + targets Map'],
    hostGroup: 'emitDefinedPath（受控宿主边界）',
    builtinStroke: ['内置 emitStroke', '标准描边与装饰管线'],
    customKind: ['自定义 kind.compile', '自绘或按需复用 emitStroke'],
    snapshot: ['输出快照', '整理图元与边界点'],
    prepStroke: ['prepared.stroke', '内置描边分片复用'],
    output: ['CompiledPath', 'targets · emit | null · stroke'],
  },
  en: {
    entry: ['compilePath', 'PathResolution · context'],
    fastEmit: ['prepared.emit hit', 'Skip target binding & provider compile'],
    bind: ['bindPathTargets', 'Index targets by PropertyPath'],
    prepTargets: ['prepared.targets', 'Restore step targets on hit'],
    bound: ['BoundPathResolution', 'canon + targets Map'],
    hostGroup: 'emitDefinedPath (host boundary)',
    builtinStroke: ['Builtin emitStroke', 'Standard stroke & decors'],
    customKind: ['Custom kind.compile', 'Custom emit or emitStroke'],
    snapshot: ['Output snapshot', 'Snapshot primitives & bounds'],
    prepStroke: ['prepared.stroke', 'Builtin stroke slice reuse'],
    output: ['CompiledPath', 'targets · emit | null · stroke'],
  },
};
