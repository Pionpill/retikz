import type { Lang } from '@/i18n';

export type PathEmitDefinedCopy = {
  entry: readonly [string, string];
  ctx: readonly [string, string];
  compileGroup: string;
  builtin: readonly [string, string];
  custom: readonly [string, string];
  snapshot: readonly [string, string];
  nullCase: readonly [string, string];
  output: readonly [string, string];
};

export const pathEmitDefinedI18n: Record<Lang, PathEmitDefinedCopy> = {
  zh: {
    entry: ['emitDefinedPath', 'boundRes · ctx · prep?'],
    ctx: ['createPathDefinitionContext', '派生受控宿主视图'],
    compileGroup: 'definition.compile(ctx)',
    builtin: ['内置 stroke', '直返 emitStroke · 单次包装'],
    custom: ['自定义 kind', '自绘 / 复用 emitStroke + wrapOutput'],
    snapshot: ['snapshotPathCompileResult', '整理并快照图元与边界点'],
    nullCase: ['null 空绘制分支', '合法空结果直出 · 区分 undefined'],
    output: ['{ emit, stroke? }', 'PathEmitOutput | null'],
  },
  en: {
    entry: ['emitDefinedPath', 'boundRes · ctx · prep?'],
    ctx: ['createPathDefinitionContext', 'Derive isolated host view'],
    compileGroup: 'definition.compile(ctx)',
    builtin: ['Built-in stroke', 'Direct emitStroke · single wrap'],
    custom: ['Custom kind', 'Custom / emitStroke + wrapOutput'],
    snapshot: ['snapshotPathCompileResult', 'Snapshot primitives & bounds'],
    nullCase: ['null empty draw', 'Legal empty result vs undefined'],
    output: ['{ emit, stroke? }', 'PathEmitOutput | null'],
  },
};
