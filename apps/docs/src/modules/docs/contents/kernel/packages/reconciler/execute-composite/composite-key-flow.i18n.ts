import type { Lang } from '@/i18n';

/** key 索引建立与下游消费流程图的双语文本 */
export const compositeKeyFlowI18n = {
  zh: {
    assign: ['解析输出项 key', '显式 key / ctx.keyed · 缺省取下标'],
    indexGroup: '建立结构索引（CompositeOutputList）',
    siblingKey: ['同父兄弟索引 keys', '重复告警 · 后胜出 · 不共享缓存'],
    scopeKey: ['显式 Scope 索引 scopeKeys', '当前实例内唯一 · 重复直接报错'],
    consumerGroup: '支撑两类增量能力',
    reuse: ['增量阶段复用', '跨轮槽位对齐与页级跳过'],
    patchAddr: ['patches 精准寻址', 'parent（显式 Scope）· target（兄弟）'],
  },
  en: {
    assign: ['Resolve Item key', 'Explicit key / ctx.keyed · else index'],
    indexGroup: 'Build Structural Indices (CompositeOutputList)',
    siblingKey: ['Sibling Index (keys)', 'Duplicate warns · last-wins · no cache'],
    scopeKey: ['Explicit Scope Index (scopeKeys)', 'Unique per instance · duplicate throws'],
    consumerGroup: 'Powers Two Incremental Features',
    reuse: ['Incremental Stage Reuse', 'Cross-batch slot matching & page skip'],
    patchAddr: ['patches Addressing', 'parent (explicit Scope) · target (sibling)'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
