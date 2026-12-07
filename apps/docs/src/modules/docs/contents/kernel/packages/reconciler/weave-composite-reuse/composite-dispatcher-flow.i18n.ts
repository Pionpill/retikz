/** Composite 生成子树三层复用分派流程图的双语标签 */
export const compositeDispatcherFlowI18n = {
  zh: {
    locator: ['生成出现定位与显式 key', 'CompileOccurrenceLocator · key?'],
    cursor: ['对齐槽位游标', 'SlotCursor (current → next)'],
    blockGroup: '整块 / 整页短路命中（可选）',
    pageBlock: ['分页闭合输出块', 'stage.pages (block hit)'],
    scopeBlock: ['闭合生成 Scope 块', 'slot.scopeBlock (block hit)'],
    fallbackGroup: '未命中：细粒度分派复用',
    leaf: ['单元素复用', 'executeWeave* (slot stage)'],
    probe: ['隔离试算与重放槽', 'slot.probe · slot.replay'],
  },
  en: {
    locator: ['Occurrence locator & key', 'CompileOccurrenceLocator · key?'],
    cursor: ['Align slot cursor', 'SlotCursor (current → next)'],
    blockGroup: 'Whole-block / page shortcuts',
    pageBlock: ['Closed output page', 'stage.pages (block hit)'],
    scopeBlock: ['Closed generated Scope', 'slot.scopeBlock (block hit)'],
    fallbackGroup: 'Miss: per-element dispatch',
    leaf: ['Per-element reuse', 'executeWeave* (slot stage)'],
    probe: ['Isolated probe & replay', 'slot.probe · slot.replay'],
  },
} as const;
