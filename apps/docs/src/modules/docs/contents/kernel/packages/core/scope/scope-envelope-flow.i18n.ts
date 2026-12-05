import type { Lang } from '@/i18n';

export type ScopeEnvelopeFlowCopy = {
  entry: readonly [string, string];
  skipEnv: readonly [string, string];
  envGroup: string;
  rectLane: readonly [string, string];
  circleLane: readonly [string, string];
  envOut: readonly [string, string];
  publishGroup: string;
  named: readonly [string, string];
  anon: readonly [string, string];
};

export const scopeEnvelopeFlowI18n: Record<Lang, ScopeEnvelopeFlowCopy> = {
  zh: {
    entry: ['layouts[]', '有序子布局角点与坐标'],
    skipEnv: ['匿名无需包络 / 命中缓存', '传空占位或复用旧包络直接跳过'],
    envGroup: 'layoutScopeEnvelope 聚合',
    rectLane: ['rectangle（三纯函数增量合并）', 'calculateBounds → mergeBounds → compileEnvelope'],
    circleLane: ['circle（最小包围圆）', '收集全部角点 → minimalEnclosing'],
    envOut: ['CompiledScopeGeometry', '局部包络 rect + margin'],
    publishGroup: 'projectScopeCompileLayouts 向上汇报',
    named: ['具名 Scope（有 id）', '仅贡献变换后的 [envelope]'],
    anon: ['匿名 Scope（无 id）', '透传全部变换后的 children'],
  },
  en: {
    entry: ['layouts[]', 'Ordered child corners & points'],
    skipEnv: ['Unused anonymous / cache hit', 'Pass empty placeholder or reuse cached'],
    envGroup: 'layoutScopeEnvelope aggregation',
    rectLane: ['rectangle (3 pure helpers)', 'calculateBounds → mergeBounds → compileEnvelope'],
    circleLane: ['circle (min enclosing circle)', 'Collect all corners → minimalEnclosing'],
    envOut: ['CompiledScopeGeometry', 'Local envelope rect + margin'],
    publishGroup: 'projectScopeCompileLayouts upward',
    named: ['Named Scope (has id)', 'Contributes transformed [envelope] only'],
    anon: ['Anonymous Scope (no id)', 'Forwards all transformed children'],
  },
};
